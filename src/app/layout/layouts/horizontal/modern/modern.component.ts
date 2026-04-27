import { Component, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { FuseMediaWatcherService } from '@fuse/services/media-watcher';
import {
    FuseNavigationService,
    FuseVerticalNavigationComponent,
} from '@fuse/components/navigation';
import { Navigation } from 'app/core/navigation/navigation.types';
import { NavigationService } from 'app/core/navigation/navigation.service';
import { AlertService } from 'app/core/alert/alert.service';
import { AmazonService } from 'app/core/amazon/amazon.service';
import { Constants } from 'app/shared/constants';

@Component({
    selector: 'modern-layout',
    templateUrl: './modern.component.html',
    styleUrls: ['./modern.component.scss'],
    encapsulation: ViewEncapsulation.None,
})
export class ModernLayoutComponent implements OnInit, OnDestroy {
    isScreenSmall: boolean;
    navigation: Navigation;
    alertMessage: string;
    allMarketplaces = Constants.amazonMarketplaces;
    storeDetails: any;
    selectedMarketplace: any;
    currentUrl: string = '';
    private _unsubscribeAll: Subject<any> = new Subject<any>();

    /**
     * Constructor
     */
    constructor(
        private _activatedRoute: ActivatedRoute,
        private _router: Router,
        private _alertService: AlertService,
        private _navigationService: NavigationService,
        private _fuseMediaWatcherService: FuseMediaWatcherService,
        private _fuseNavigationService: FuseNavigationService,
        private _amazonService: AmazonService
    ) { }

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    /**
     * Getter for current year
     */
    get currentYear(): number {
        return new Date().getFullYear();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        this._router.events.subscribe(() => {
            this.currentUrl = this._router.url;
            console.log('Current URL:', this.currentUrl);
        });

        // Subscribe to navigation data
        this._navigationService.navigation$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((navigation: Navigation) => {
                this.navigation = navigation;
            });

        this._amazonService.marketplace$.subscribe((r) => {
            if (r && r.length) {
                this.storeDetails[0].marketplace_ids = r.map(
                    m => m.marketplace_name
                );
            }
        });
        this.getSellerMarketplacesById();

        this._alertService.message$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((message: string) => {
                this.alertMessage = message;
            });

        // Subscribe to media changes
        this._fuseMediaWatcherService.onMediaChange$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe(({ matchingAliases }) => {
                // Check if the screen is small
                this.isScreenSmall = !matchingAliases.includes('md');
            });
    }

    getMarketplaces(marketplaceIds: string[]): any {
        return this.allMarketplaces.filter(marketplace =>
            marketplaceIds.includes(marketplace.id)
        );
    }

    onMarketplaceSelect(selectedMarketplaceId: string): any {
        this._amazonService.setSelectedMarketplace(selectedMarketplaceId);
    }

    getSellerMarketplacesById(): any {
        this._amazonService
            .getMarketplaceBaseOnSeller()
            .subscribe((data: any) => {
                console.log('Marketplace API response:', data);
                if (data.status === 200) {
                    if (data.data.length > 0) {
                        this.storeDetails = data.data;
                        console.log('Store details loaded:', this.storeDetails);
                        this.selectedMarketplace =
                            localStorage.getItem('selectedMarketplaceId') ||
                            this.storeDetails[0].marketplace_ids[0];
                        this._amazonService.setSelectedMarketplace(
                            this.selectedMarketplace
                        );
                    } else {
                        console.log('No store data found');
                    }
                }
            }, (error) => {
                console.error('Marketplace API error:', error);
            });
    }

    /**
     * On destroy
     */
    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this._unsubscribeAll.next(null);
        this._unsubscribeAll.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Toggle navigation
     *
     * @param name
     */
    toggleNavigation(name: string): void {
        // Get the navigation
        const navigation =
            this._fuseNavigationService.getComponent<FuseVerticalNavigationComponent>(
                name
            );

        if (navigation) {
            // Toggle the opened status
            navigation.toggle();
        }
    }
}
