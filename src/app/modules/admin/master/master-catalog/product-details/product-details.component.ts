import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { OverlayRef } from '@angular/cdk/overlay';
import { MatDrawerToggleResult } from '@angular/material/sidenav';
import { Subject } from 'rxjs';
import { MasterCatalogComponent } from '../master-catalog.component';
import { InventoryService } from 'app/core/inventory/inventory.service';


@Component({
    standalone: false,
    selector: 'product-details',
    templateUrl: './product-details.component.html',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProdcutDetailsComponent implements OnInit, OnDestroy {
    isLoading: boolean = true;
    productId: string;
    productData: any;
    private _tagsPanelOverlayRef: OverlayRef;
    private _unsubscribeAll: Subject<any> = new Subject<any>();
    /**
     * Constructor
     */
    constructor(
        private _SellersListComponent: MasterCatalogComponent,
        private _activatedRoute: ActivatedRoute,
        private _inventoryService: InventoryService,
        private _changeDetectorRef: ChangeDetectorRef,

    ) {
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        this._activatedRoute.paramMap.subscribe((params) => {
            this.productId = params.get('id');
            this.fetchInventory();
        });
    }
    /**
     * On destroy
     */
    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this._unsubscribeAll.next(null);
        this._unsubscribeAll.complete();

        // Dispose the overlays if they are still on the DOM
        if (this._tagsPanelOverlayRef) {
            this._tagsPanelOverlayRef.dispose();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close the drawer
     */
    closeDrawer(): Promise<MatDrawerToggleResult> {
        return this._SellersListComponent.matDrawer.close();
    }

    fetchInventory(): any {
        this._inventoryService.getInventoryById(this.productId).subscribe((data: any) => {
            if (data && data.data) {
                this.productData = data.data;
                this.isLoading = false;
                this._SellersListComponent.matDrawer.open();
                this._changeDetectorRef.markForCheck();
            }
        });
    }



}
