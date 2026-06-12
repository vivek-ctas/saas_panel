import { GeneralSettingService } from './../../../../core/general-setting/general-setting.service';
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import {
    FormArray,
    FormBuilder,
    FormControl,
    FormGroup,
    Validators,
} from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { FuseConfirmationService } from '@fuse/services/confirmation';
import { FuseUtilsService } from '@fuse/services/utils';
import { LocalStorageService } from 'app/core/local/local-storage.service';
import { SessionStorageService } from 'app/core/local/session-storage.service';
import { UserSessionsService } from 'app/core/session/user-sessions.service';
import { Constants } from 'app/shared/constants';
import { Subject } from 'rxjs';
import { NavigationService } from 'app/core/navigation/navigation.service';

@Component({
    standalone: false,
    selector: 'app-general-setting',
    templateUrl: './general-setting.component.html',
    styleUrls: ['./general-setting.component.scss'],
})
export class GeneralSettingComponent implements OnInit, OnDestroy {
    marketPlaceFormGroup: FormGroup;
    isLoading = false;
    isSuperAdmin: boolean = false;
    marketPlaceId = '';
    repricerMode: boolean;
    amzStatus: Number;
    tooltip = Constants.settingDetails;
    rolePermission: any = {};
    updateStatusConfirm: FormGroup;
    isFormVisible = false;
    marketplaceData: Array<any> = ([] = []);
    seller: any;
    marketplaceConstants = Constants.amazonMarketplaces;
    imporsonatePageId: any;
    private _unsubscribeAll: Subject<any> = new Subject<any>();

    constructor(
        private _formBuilder: FormBuilder,
        private _generalSettingService: GeneralSettingService,
        private _utilService: FuseUtilsService,
        private _confirmationService: FuseConfirmationService,
        private _changeDetectorRef: ChangeDetectorRef,
        private _activeRoute: ActivatedRoute,
        private _userSessionService: UserSessionsService,
        private _navigationService: NavigationService
    ) {
        this._activeRoute.params.subscribe((data) => {
            this.seller = this._userSessionService.getCurrentUser();
        });
        this._userSessionService.currentSellerId$.subscribe((data) => {
            if (data) { this.imporsonatePageId = data; }
        });
    }

    ngOnInit(): void {
        this.isSuperAdmin = this._navigationService.isSuperAdmin;
        this._navigationService.sellerRoleData$.subscribe((data) => {
            this.rolePermission = this._navigationService.getPermissionByRoute(data, '/master/general-setting');
        });
        this._navigationService.userRoleData.subscribe((data) => {
            if (!this.rolePermission || !Object.keys(this.rolePermission).length) {
                this.rolePermission = this._navigationService.getPermissionByRoute(data, '/master/general-setting');
            }
        });
        this.marketPlaceFormGroup = this._formBuilder.group({
            amz_margin_mode: new FormControl('FIX', Validators.required),
            amz_product_type: new FormControl('retail', Validators.required),
            amz_fullfillment_by: new FormControl('FBM', Validators.required),
            amz_margin: new FormControl(0, Validators.required),
            amz_handling_time: new FormControl(1, Validators.required),
            marketplaces: this._formBuilder.array([]),
        });
        this.updateStatusConfirm = this._utilService.confirmMessage(
            'Confirmation',
            'Are you sure you want to enable/disable amazon marketplace?',
            'Yes'
        );

        this.getMarketplaceById();

        // Adding some initial values if needed
    }

    ngOnDestroy(): void {
        this.isFormVisible = false;
        // Unsubscribe from all subscriptions
        this._unsubscribeAll.next(0);
        this._unsubscribeAll.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    updateSettingBySeller(): void {
        if (this.marketPlaceFormGroup.invalid) {
            return;
        }

        // Get the marketPlace object
        const formData = this.marketPlaceFormGroup.getRawValue();
        formData.marketplaces = this.marketplaces.value.map(marketplace => ({
            marketplace_name: marketplace.marketplace_name,
            shipping_config: marketplace.shipping_config,
            shipping_rate:
                marketplace.shipping_config === 'exclusive'
                    ? marketplace.shipping_rate
                    : 0,
        }));

        this.isLoading = true;
        this._generalSettingService
            .updateSetting(this.seller.id, formData)
            .subscribe(
                () => {
                    this.isLoading = false;
                    this._utilService.onSuccess(
                        'Setting has been updated successfully.'
                    );
                    this._changeDetectorRef.markForCheck();
                    this.getMarketplaceById();
                },
                ({ error }) => {
                    this.isLoading = false;
                    this._utilService.onError(error.message);
                    this._changeDetectorRef.markForCheck();
                }
            );
    }

    getMarketplaceById(): void {
        this._generalSettingService
            .getSettingBySellerId(this.seller.id)
            .subscribe((data: any) => {
                if (data.status === 200) {
                    if (data.data.length > 0) {
                        this.isFormVisible = true;
                        this.amzStatus = data.data[0].amz_status;
                        this.marketPlaceFormGroup.patchValue(data.data[0]);
                        this.manageMarketplaces(data.data[0].marketplaces);
                    } else {
                        this.isFormVisible = false;
                    }
                }
            });
    }

    // Getter for marketplaces FormArray
    get marketplaces(): FormArray {
        return this.marketPlaceFormGroup.get('marketplaces') as FormArray;
    }

    // Method to add a new marketplace
    manageMarketplaces(marketPlaceList) {
        // first clear the marketplaces
        this.marketplaces.clear();
        for (let i = 0; i < marketPlaceList.length; i++) {
            const marketplaceGroup = this._formBuilder.group({
                marketplace_name: new FormControl(
                    marketPlaceList[i].marketplace_name,
                    Validators.required
                ),
                shipping_config: new FormControl(
                    marketPlaceList[i].shipping_config,
                    Validators.required
                ),
                shipping_rate: new FormControl(
                    marketPlaceList[i].shipping_rate
                ),
            });

            this.marketplaces.push(marketplaceGroup);
        }
    }

    // Submit the form (just for testing, can be linked to API)
    stopScrollingWheel(e): void {
        return e.target.blur();
    }

    getStatus(status): any {
        if (status === 1) {
            return true;
        } else {
            return false;
        }
    }

    toggleCompleted(event): void {
        const dialogRef = this._confirmationService.open(
            this.updateStatusConfirm.value
        );
        dialogRef.afterClosed().subscribe((result) => {
            if (result === 'confirmed') {
                this._generalSettingService
                    .updateSetting(this.seller.id, {
                        amz_status: event.source.checked ? 1 : 0,
                    })
                    .subscribe(
                        () => {
                            this.amzStatus = event.source.checked ? 1 : 0;
                            this._changeDetectorRef.markForCheck();
                            this._utilService.onSuccess(
                                'Status has been updated successfully!'
                            );
                        },
                        (error) => {
                            this._utilService.onError(error.message);
                            this._changeDetectorRef.markForCheck();
                        }
                    );
            } else {
                event.source.checked = !event.source.checked;
                this._changeDetectorRef.markForCheck();
            }
        });
    }

    onMarginInput(event: any, type: any): void {
        const input = event.target as HTMLInputElement;

        // Ensure the value is not negative
        let value = input.value;

        if (value.startsWith('-')) {
            value = value.replace('-', ''); // Remove the negative sign
        }

        // Ensure the value doesn't exceed 4 characters
        if (value.length > 4) {
            value = value.slice(0, 4);
        }

        // Update the input and form control value
        input.value = value;
        this.marketPlaceFormGroup.get(type)?.setValue(value);
    }

    getOriginalCountyNameAndCurrency(marketplaceID: string): string {
        if (marketplaceID) {
            const marketplace = this.marketplaceConstants.find(marketplace => marketplace.id === marketplaceID);
            return marketplace ? ` ${marketplace.countryName}(${marketplace.currency})` : '-';
        }
        return '-';
    }
}
