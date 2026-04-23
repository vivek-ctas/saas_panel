import { FuseUtilsService } from '@fuse/services/utils';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, TemplateRef, ViewChild, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { OverlayRef } from '@angular/cdk/overlay';
import { MatDrawerToggleResult } from '@angular/material/sidenav';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { SellersListComponent } from '../list/list.component';
import { UserService } from 'app/core/user/user.service';
import { User } from 'app/core/user/user.types';
import { PasswordValidation } from 'app/core/helpers/password-validator';
import { environment } from 'environments/environment';
import { NavigationService } from 'app/core/navigation/navigation.service';


@Component({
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
         private _navigationService: NavigationService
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
            first_name: new FormControl('', Validators.required),
            last_name: new FormControl('', Validators.required),
            contact_no: new FormControl('', [
                Validators.required,
                Validators.pattern('^[0-9]{10}$') // validate 10 digit number
            ]),
            email: new FormControl('', [Validators.required, Validators.email]),
            business_address: new FormControl('', Validators.required), // Business Address
            password: new FormControl('', [PasswordValidation.PasswordPattern]),
            confirm_password: new FormControl(''),
        }, {
            validators: PasswordValidation.PasswordMatch,
        });

        this._userService.seller$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((user: User) => {
                this._SellersListComponent.matDrawer.open();
                this.sellerForm.reset();
                if (user) {
                    this.seller = user;
                    this.seller['password'] = '';
                    this.seller['confirm_password'] = '';
                    this.sellerForm.patchValue(this.seller);
                    this.toggleEditMode(false);
                }
                else {
                    this.isAdd = true;
                    this.toggleEditMode(true);
                }
                this._changeDetectorRef.markForCheck();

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
        this.btnDisable = true;
        const formData = this.sellerForm.getRawValue();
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
                    this._router.navigate(['../'], { relativeTo: this._activatedRoute, });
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
                    this._router.navigate(['../'], { relativeTo: this._activatedRoute, });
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

    togglePasswordVisibility(): void{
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
        return item.id || index;
    }
}
