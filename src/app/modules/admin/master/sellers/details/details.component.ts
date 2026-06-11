import { FuseUtilsService } from '@fuse/services/utils';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, TemplateRef, ViewChild, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { OverlayRef } from '@angular/cdk/overlay';
import { MatDrawerToggleResult } from '@angular/material/sidenav';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { SellersListComponent } from '../list/list.component';
import { UserService } from 'app/core/user/user.service';
import { User } from 'app/core/user/user.types';
import { PasswordValidation } from 'app/core/helpers/password-validator';
import { environment } from 'environments/environment';
import { NavigationService } from 'app/core/navigation/navigation.service';
import { PlanService } from 'app/core/manage-plan/plan.service';
import { PortalService } from 'app/core/portal/portal.service';


@Component({
    standalone: false,
    selector: 'contacts-details',
    templateUrl: './details.component.html',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SellerDetailsComponent implements OnInit, OnDestroy {
    editMode: boolean = false;
    tagsEditMode: boolean = false;
    sellerForm: FormGroup;
    showPassword = false;
    showConfirmPassword = false;
    seller: any;
    imgPath = environment.uploadPath;
    btnDisable: boolean;
    isLoading: boolean;
    isAdd: boolean = false;
    userId: any;
    permissionGuard: any = {};
    private _unsubscribeAll: Subject<any> = new Subject<any>();
    private _tagsPanelOverlayRef: OverlayRef;
    planList: any[] = [];
    shopList: any[] = [];
    selectedPlan: any;
    selectedShop: any;
    showPlanSelection: boolean = true;
    shopDynamicFields: any[] = [];
    dynamicFieldsForm: FormGroup;
    portalList: any[] = [];

    /**
     * Constructor
     */
    constructor(
        private _changeDetectorRef: ChangeDetectorRef,
        private _SellersListComponent: SellersListComponent,
        private _activatedRoute: ActivatedRoute,
        private _userService: UserService,
        private _utilService: FuseUtilsService,
        private _router: Router,
        private _formBuilder: FormBuilder,
        private _navigationService: NavigationService,
        private _planService: PlanService,
        private _portalService: PortalService,
        private _httpClient: HttpClient
    ) {
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        this._navigationService.userRoleData.subscribe((data) => {
            if (data && data?.permissions && Array.isArray(data?.permissions) && data?.permissions.find((item: any) => item.section_name === 'Sellers')) {
                this.permissionGuard = data?.permissions.find(item => item.section_name === 'Sellers');
            }
        });
        // Open the drawer
        this._SellersListComponent.matDrawer.open();


        // Create the contact form
        this.sellerForm = this._formBuilder.group({
            first_name: new FormControl('', [
                Validators.required,
                Validators.maxLength(20)
            ]),
            last_name: new FormControl('', [
                Validators.required,
                Validators.maxLength(20)
            ]),
            contact_no: new FormControl('', [
                Validators.required,
                Validators.pattern('^[0-9]{10}$') // validate 10 digit number
            ]),
            email: new FormControl('', [Validators.required, Validators.email]),
            business_address: new FormControl('', Validators.required), // Business Address
            password: new FormControl('', [PasswordValidation.PasswordPattern]),
            confirm_password: new FormControl(''),
            portal_id: new FormControl('', Validators.required)
            // plan_id: new FormControl('', Validators.required),
        }, {
            validators: PasswordValidation.PasswordMatch,
        });
        this._activatedRoute.paramMap
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe(params => {

                const id = params.get('id');

                if (id && id !== 'add') {

                    // EDIT
                    this.isAdd = false;
                    this.editMode = false;

                    this._userService.getSellerById(id).subscribe();

                } else {

                    // ADD
                    this.isAdd = true;
                    this.editMode = true;

                    this.seller = null;
                    this._userService.clearSeller();
                    this.sellerForm.reset({
                        first_name: '',
                        last_name: '',
                        email: '',
                        contact_no: '',
                        business_address: '',
                        // plan_id: '',
                        password: '',
                        confirm_password: ''

                    });

                    this._changeDetectorRef.markForCheck();
                }
            });

        this._userService.seller$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((user: User) => {

                if (!user || this.isAdd) {

                    return;
                }

                this.seller = user;

                this.sellerForm.patchValue({
                    first_name: user.first_name || '',
                    last_name: user.last_name || '',
                    email: user.email || '',
                    contact_no: user.contact_no || '',
                    business_address: user.business_address || '',
                    // plan_id: user.plan_id || '',
                    password: '',
                    confirm_password: '',
                    portal_id: user.portal_id || '',


                });

                this.editMode = false;

                this._changeDetectorRef.markForCheck();
            });

        // Load plans for selection
        this.loadPlans();
        this.loadPortals();

        // Listen to plan field changes
        this.sellerForm.get('plan_id')?.valueChanges.subscribe(value => {

            if (value && this.planList.length > 0) {
                this.selectedPlan = this.planList.find(plan => (plan._id || plan.id) === value);

                // Mark as touched if value exists
                this.sellerForm.get('plan_id')?.markAsTouched();
                this.sellerForm.get('plan_id')?.markAsDirty();


            } else {
                this.selectedPlan = null;
            }

            this._changeDetectorRef.markForCheck();
        });
    }
    loadPortals(): void {
        this._portalService.portalNameList().subscribe({
            next: (res: any) => {

                if (res?.status === 200) {
                    this.portalList = res.data || [];

                    // Default Amazon selection while adding seller
                    if (this.isAdd) {

                        const amazonPortal = this.portalList.find(
                            (x: any) =>
                                x.portal_name === 'Amazon'
                        );

                        if (amazonPortal) {
                            this.sellerForm.patchValue({
                                portal_id: amazonPortal.id
                            });
                        }
                    }

                    this._changeDetectorRef.markForCheck();
                }
            },
            error: (err) => {
                console.error(err);
            }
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

    /**
     * Toggle edit mode
     *
     * @param editMode
     */
    toggleEditMode(editMode: boolean | null = null): void {
        if (editMode === null) {
            this.editMode = !this.editMode;
        }
        else {
            this._userService.seller$.pipe(takeUntil(this._unsubscribeAll)).subscribe((user: User) => {
                if (user) {
                    this.seller = user;
                    this.seller['password'] = '';
                    this.seller['confirm_password'] = '';
                    this.sellerForm.patchValue(this.seller);
                }
            });
            this.editMode = editMode;
        }

        // Mark for check
        this._changeDetectorRef.markForCheck();
    }
    get canView(): boolean {
        if (this._navigationService.isSuperAdmin) {
            return true;
        }
        if (typeof this.permissionGuard === 'object' && Array.isArray(this.permissionGuard) && !Object.keys(this.permissionGuard).length) {
            return true;
        } else if (this.permissionGuard && 'view' in this.permissionGuard) {
            return Boolean(this.permissionGuard?.['view']);
        }
        return true;
    }
    get canUpdate(): boolean {
        if (this._navigationService.isSuperAdmin) {
            return true;
        }
        if (typeof this.permissionGuard === 'object' && Array.isArray(this.permissionGuard) && !Object.keys(this.permissionGuard).length) {
            return true;
        } else if (this.permissionGuard && 'update' in this.permissionGuard) {
            return Boolean(this.permissionGuard?.['update']);
        }
        return true;
    }
    get canDelete(): boolean {
        if (this._navigationService.isSuperAdmin) {
            return true;
        }
        if (typeof this.permissionGuard === 'object' && Array.isArray(this.permissionGuard) && !Object.keys(this.permissionGuard).length) {
            return true;
        } else if (this.permissionGuard && 'delete' in this.permissionGuard) {
            return Boolean(this.permissionGuard?.['delete']);
        }
        return true;
    }
    get canAdd(): boolean {
        if (this._navigationService.isSuperAdmin) {
            return true;
        }
        if (typeof this.permissionGuard === 'object' && Array.isArray(this.permissionGuard) && !Object.keys(this.permissionGuard).length) {
            return true;
        } else if (this.permissionGuard && 'add' in this.permissionGuard) {
            return Boolean(this.permissionGuard?.['add']);
        }
        return true;
    }
    /**
     * Update the contact
     */
    addUpdateSelectedUser(id: string): void {
        if (this.sellerForm.invalid) {
            return;
        }

        // Check if dynamic fields form is valid (only for new sellers)
        if (this.isAdd && this.dynamicFieldsForm && this.dynamicFieldsForm.invalid) {
            this._utilService.onError('Please fill all required shop-specific fields!');
            return;
        }

        this.btnDisable = true;
        const formData = this.sellerForm.getRawValue();

        // Include dynamic fields data if available
        if (this.dynamicFieldsForm) {
            formData.shop_dynamic_fields = this.dynamicFieldsForm.value;
        }
        if (formData.password !== formData.confirm_password) {
            this._utilService.onError('Password and Confirm password does not match!');
            return;
        }
        if (id !== '' && id) {
            if (formData.password === '' && formData.confirm_password === '') {
                delete formData.password;
                delete formData.confirm_password;
            }
            this._userService
                .updateUser(id, formData)
                .subscribe((newData: any) => {
                    this.btnDisable = false;
                    this.isLoading = false;
                    this._utilService.onSuccess('Seller has been updated successfully.');
                    this._changeDetectorRef.markForCheck();
                    this.closeDrawer();

                    this._router.navigate(['/master/seller']);
                    this.closeDrawer();
                }, ({ error }) => {
                    this.btnDisable = false;
                    this.isLoading = false;
                    this._utilService.onError(error.message);
                    this.btnDisable = false;
                });
        }
        else {
            this._userService
                .addUser(formData)
                .subscribe((t) => {
                    this.btnDisable = false;
                    this.isLoading = false;
                    this._utilService.onSuccess('Seller has been added successfully.');
                    this._changeDetectorRef.markForCheck();
                    this.sellerForm.reset();
                    this.closeDrawer();

                    this._router.navigate(['/master/seller']);
                    this.closeDrawer();
                }, ({ error }) => {
                    this.btnDisable = false;
                    this.isLoading = false;
                    this._utilService.onError(error.message);
                    this._changeDetectorRef.markForCheck();
                });
        }
    }

    /**
     * Toggle the tags edit mode
     */
    toggleTagsEditMode(): void {
        this.tagsEditMode = !this.tagsEditMode;
    }

    onPasswordInput(event: any): void {
        const input = event.target as HTMLInputElement;
        if (input.value.length > 50) {
            input.value = input.value.slice(0, 50);
            this.sellerForm.get('password')?.setValue(input.value);
        }
    }

    onConfirmPasswordInput(event: any): void {
        const input = event.target as HTMLInputElement;
        if (input.value.length > 50) {
            input.value = input.value.slice(0, 50);
            this.sellerForm.get('confirm_password')?.setValue(input.value);
        }
    }

    togglePasswordVisibility(): void {
        this.showPassword = !this.showPassword;
    }
    toggleConfirmPasswordVisibility(): void {
        this.showConfirmPassword = !this.showConfirmPassword;
    }
    /**
     * Track by function for ngFor loops
     *
     * @param index
     * @param item
     */
    trackByFn(index: number, item: any): any {
        return item._id || item.id || index;
    }

    loadPlans(): void {

        // Use the plan-list endpoint which doesn't require authentication
        this._httpClient.get(environment.apiBaseUrl + '/manage-plan/plan-list').subscribe((data: any) => {


            // The plan-list endpoint returns { status: number, data: Plan[], message: string }
            if (data && data.status === 200 && data.data && Array.isArray(data.data)) {
                this.planList = data.data;
                // Set initial plan if editing existing seller
                this.setInitialPlan();
            } else {
                console.error('Failed to load plans - invalid response structure:', data);

            }
            this._changeDetectorRef.markForCheck();
        }, (error) => {
            console.error('HTTP Error loading plans:', error);
            console.error(' Error details:', {
                status: error?.status,
                statusText: error?.statusText,
                message: error?.message,
                error: error?.error
            });
            this._changeDetectorRef.markForCheck();
        });
    }

    onPlanChange(event: any): void {


        // Force form control update if needed
        const planControl = this.sellerForm.get('plan_id');
        if (planControl && event.value) {

            planControl.setValue(event.value);
            planControl.markAsTouched();
            planControl.markAsDirty();

            setTimeout(() => {
                console.log(' Form control state after force update:', {
                    value: planControl.value,
                    touched: planControl.touched,
                    dirty: planControl.dirty,
                    errors: planControl.errors,
                    valid: planControl.valid
                });
            }, 50);
        }
    }

    /**
     * Set initial plan when editing existing seller
     */
    setInitialPlan(): void {
        if (!this.isAdd && this.seller && this.seller.plan_id && this.planList.length > 0) {
            this.selectedPlan = this.planList.find(plan => (plan._id || plan.id) === this.seller.plan_id);
            this._changeDetectorRef.markForCheck();
        }
    }

    /**
     * Get selected plan details
     */
    getSelectedPlanDetails(): string {
        if (!this.selectedPlan) return '';

        const details = [];
        details.push(`Price: ${this.selectedPlan.price_cents / 100} ${this.selectedPlan.currency || 'USD'}`);
        details.push(`Interval: ${this.selectedPlan.interval_count || 1} ${this.selectedPlan.interval || 'month'}`);
        details.push(`Type: ${this.selectedPlan.is_custom_plan ? 'Custom' : 'Standard'}`);

        return details.join(' | ');
    }

    /**
     * Force form validation update for plan field
     */
    forcePlanValidationUpdate(): void {
        const planControl = this.sellerForm.get('plan_id');
        const planId = planControl?.value;



        if (planControl && planId) {
            // Force update the value
            planControl.setValue(planId, { emitEvent: true });

            // Mark as touched and dirty
            planControl.markAsTouched();
            planControl.markAsDirty();

            // Update change detection multiple times
            this._changeDetectorRef.detectChanges();

            setTimeout(() => {
                this._changeDetectorRef.detectChanges();
                console.log(' Plan control after force update:', {
                    value: planControl.value,
                    touched: planControl.touched,
                    dirty: planControl.dirty,
                    errors: planControl.errors,
                    valid: planControl.valid
                });
                console.log(' Form valid after force update:', this.sellerForm.valid);
            }, 10);
        }
    }



}
