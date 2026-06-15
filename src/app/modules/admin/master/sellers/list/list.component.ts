import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Inject, OnDestroy, OnInit, QueryList, ViewChild, ViewChildren, ViewEncapsulation, AfterViewInit } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { MatDrawer } from '@angular/material/sidenav';
import { fromEvent, merge, Observable, Subject } from 'rxjs';
import { debounceTime, filter, map, switchMap, takeUntil } from 'rxjs/operators';
import { FuseMediaWatcherService } from '@fuse/services/media-watcher';
import { UserService } from 'app/core/user/user.service';
import { Pagination } from 'app/core/pagination/pagination.types';
import { User } from 'app/core/user/user.types';
import { Constants } from 'app/shared/constants';
import { getPageSize } from 'app/shared/pagination.util';
import { FuseConfirmationService } from '@fuse/services/confirmation/confirmation.service';
import { FuseUtilsService } from '@fuse/services/utils';
import { environment } from 'environments/environment';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import _, { sortBy } from 'lodash';
import { UserSessionsService } from 'app/core/session/user-sessions.service';
import { PortalService } from 'app/core/portal/portal.service';
import { NavigationService } from 'app/core/navigation/navigation.service';

@Component({
    standalone: false,
    selector: 'contacts-list',
    templateUrl: './list.component.html',
    styleUrls: ['./list.component.scss'],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SellersListComponent implements OnInit, OnDestroy, AfterViewInit {
    @ViewChild('matDrawer', { static: true }) matDrawer: MatDrawer;
    @ViewChildren(MatPaginator) private _paginators: QueryList<MatPaginator>;
    @ViewChild(MatSort) private _sort: MatSort;

    removeSellerConfirm: FormGroup;
    sellerStatusfromGroup: FormGroup;
    toggleSellerStatusConfirm: FormGroup;
    searchInputControl: FormControl = new FormControl();
    tooltip = Constants.sellerDetails;

    sellerFormInput: Observable<User[]>;

    pagination: Pagination;
    sellersCount: number = 0;
    drawerMode: 'side' | 'over';
    imgPath = environment.uploadPath;
    pageLimit: number = Constants.pageLimit;
    pageOptions: number[] = Constants.pageOptions;
    contactsTableColumns: string[] = ['name', 'email', 'phoneNumber', 'job'];
    portalList: Record<string, string>[] = [];

    tmpQry: any;
    selectedSeller: any;
    searchValue: any = '';
    showFilter: boolean = false;
    isLoading: boolean;
    isAllPortalSelect: boolean = false;
    expandedSeller: string | null = null;
    countBasedFilter: Record<string, string> = {};
    permissionGuard: any = {};
    portalMap: Record<string, string> = {};

    private _unsubscribeAll: Subject<any> = new Subject<any>();
    p: (...data: any[]) => void = console.log;

    readonly headers: Record<string, string>[] = [
        { key: '', },
        { key: 'Seller', sortBy: 'first_name' },
        { key: 'Email', sortBy: 'email' },
        { key: 'Contact', sortBy: 'contact_no' },
        { key: 'Orders' },
        { key: 'Products', sortBy: 'product_count' },
        { key: 'Shops', },
        { key: 'Status' },
        { key: 'Actions' }];
    /**
     * Constructor
     */
    constructor(
        private _activatedRoute: ActivatedRoute,
        private _changeDetectorRef: ChangeDetectorRef,
        private _userService: UserService,
        private _confirmationService: FuseConfirmationService,
        private _utilService: FuseUtilsService,
        @Inject(DOCUMENT) private _document: any,
        private _router: Router,
        private _fuseMediaWatcherService: FuseMediaWatcherService,
        private _formBuilder: FormBuilder,
        private _userSessionService: UserSessionsService,
        private _portalService: PortalService,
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
            if (data && data?.permissions && Array.isArray(data?.permissions) && data?.permissions.find((item: any) => item?.section_name === 'Sellers')) {
                this.permissionGuard = data?.permissions.find(item => item?.section_name === 'Sellers');
            }
        });
        this.sellerStatusfromGroup = this._formBuilder.group({
            status: [''],
            minProduct: [''],
            maxProduct: [''],
            eqProduct: [''],
            maxOrder: [''],
            minOrder: [''],
            eqOrder: [''],
            shops: ['']
        });
        // this.sellerStatusfromGroup.valueChanges.subscribe(data => {
        //     this.countBasedFilter = Object.fromEntries(Object.entries(data).filter(([_, v]: [string, string]) => !!v || parseInt(v) === 0)) as Record<string, string>
        // })
        // Get the contacts
        this._userService.pagination$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((pagination: Pagination) => {
                // Update the pagination
                this.pagination = pagination;
                this._changeDetectorRef.markForCheck();
            });
        this._userService.users$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((user: User[]) => {
                this.sellersCount = user.length;
                this._changeDetectorRef.markForCheck();
            });
        this.removeSellerConfirm = this._utilService.confirmMessage('Confirmation', 'Are you sure you want to delete seller?', 'Yes');

        this.toggleSellerStatusConfirm = this._utilService.confirmMessage('Confirmation', 'Are you sure you want to update seller status?', 'Yes');

        this._userService.pagination$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((pagination: Pagination) => {
                // Update the pagination
                this.pagination = pagination;
                this._changeDetectorRef.markForCheck();
            });
        this._userService.seller$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((user: User) => {
                // Update the pagination
                this.selectedSeller = user;
                this._changeDetectorRef.markForCheck();
            });

        this.sellerFormInput = this._userService.users$;

        // Subscribe to search input field value changes
        this.searchInputControl.valueChanges
            .pipe(
                takeUntil(this._unsubscribeAll),
                debounceTime(300),
                switchMap((query) => {
                    this.searchValue = query ? query.trim() : '';
                    this.isLoading = true;
                    this.pagination.page = 1;
                    return this._userService.getUsers(
                        this.pagination.page,
                        getPageSize(this._paginators?.first),
                        'first_name',
                        'asc',
                        this.searchValue,
                        this.tmpQry,
                        this.countBasedFilter,
                    );
                }),
                map(() => {
                    this.isLoading = false;
                })
            )
            .subscribe();

        this.sellerStatusfromGroup.valueChanges
            .pipe(
                takeUntil(this._unsubscribeAll),
                debounceTime(300),
                switchMap((query) => {
                    if (Array.isArray(query['shops'])) {
                        query['shops'] = query['shops'].join('|');
                    }
                    this.isLoading = true;
                    this.countBasedFilter = Object.fromEntries(Object.entries(query).filter(([_, v]: [string, string]) => !!v || parseInt(v) === 0)) as Record<string, string>;
                    return this._userService.getUsers(
                        1,
                        getPageSize(this._paginators?.first),
                        'createdAt',
                        'desc',
                        this.searchValue,
                        {},
                        this.countBasedFilter
                    );
                }),
                map(() => {
                    this.isLoading = false;
                })
            )
            .subscribe();

        // Subscribe to MatDrawer opened change
        this.matDrawer.openedChange.subscribe((opened) => {
            if (!opened) {
                // Remove the selected contact when drawer closed
                // this.selectedContact = null;

                // Mark for check
                this._changeDetectorRef.markForCheck();
            }
        });

        // Subscribe to media changes
        this._fuseMediaWatcherService.onMediaChange$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe(({ matchingAliases }) => {

                // Set the drawerMode if the given breakpoint is active
                if (matchingAliases.includes('lg')) {
                    this.drawerMode = 'side';
                }
                else {
                    this.drawerMode = 'over';
                }

                // Mark for check
                this._changeDetectorRef.markForCheck();
            });
        this.getPortalList();

        // Listen for shortcuts
        fromEvent(this._document, 'keydown')
            .pipe(
                takeUntil(this._unsubscribeAll),
                filter<KeyboardEvent>(event =>
                    (event.ctrlKey === true || event.metaKey) // Ctrl or Cmd
                    && (event.key === '/') // '/'
                )
            )
            .subscribe(() => {
                // this.createContact();
            });
    }
    // filterQry(arg0: number, pageLimit: number, arg2: string, arg3: string, tmpQry: any, filterQry: any): Observable<{ pagination: Pagination; data: User[] }> {
    //     throw new Error('Method not implemented.');
    // }
    getPortalList(): void {
        this._portalService.portalNameList().subscribe((data) => {
            if (data?.status === 200) {
                this.portalList = data.data || [];

                this.portalMap = {};
                this.portalList.forEach((portal: any) => {
                    this.portalMap[portal.id || portal._id] =
                        portal.portal_name || portal.name;
                });

                this._changeDetectorRef.markForCheck();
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
    }

    ngAfterViewInit(): void {
        // this.OpenAddProductPopup(this.addProductTemplate, 'add');
        this._paginators.changes.subscribe(() => {
            this.setupSortAndPagination();
        });
        // Initial setup in case paginators are already available
        this.setupSortAndPagination();
    }

    setupSortAndPagination(): void {
        if (this._sort && this._paginators.first) {
            // Mark for check
            this._changeDetectorRef.markForCheck();

            // If the user changes the sort order...
            this._sort.sortChange
                .pipe(takeUntil(this._unsubscribeAll))
                .subscribe(() => {
                    // Reset back to the first page
                    this._paginators.first.pageIndex = 0;
                });

            // Get user if sort or page changes
            merge(this._sort.sortChange, this._paginators.first.page)
                .pipe(
                    switchMap(() => {
                        this.isLoading = true;
                        const page = this._paginators.first.pageIndex + 1;
                        return this._userService.getUsers(
                            page,
                            getPageSize(this._paginators.first),
                            this._sort.active,
                            this._sort.direction,
                            this.searchValue,
                            this.tmpQry,
                            this.countBasedFilter
                        );
                    }),
                    map(() => {
                        this.isLoading = false;
                    })
                )
                .subscribe();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * On backdrop clicked
     */
    onBackdropClicked(): void {
        // Go back to the list
        this._router.navigate(['./'], { relativeTo: this._activatedRoute });

        // Mark for check
        this._changeDetectorRef.markForCheck();
    }

    getStatus(status): boolean {
        if (status === 0) {
            return false;
        } else {
            return true;
        }
    }
    get shopControl(): FormControl {
        return this.sellerStatusfromGroup.get('shops') as FormControl;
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

    toggleSellerStatus(seller: any, event: any): void {
        const sellerId = seller?.id || seller?._id;

        const dialogRef = this._confirmationService.open(
            this.toggleSellerStatusConfirm.value
        );

        dialogRef.afterClosed().subscribe((result) => {
            if (result === 'confirmed') {

                this._userService
                    .changeSellerStatus(
                        sellerId,
                        'change-seller-status'
                    ).subscribe(() => {
                        this._utilService.onSuccess('Seller status has been changed successfully.');
                    }, ({ error }) => {
                        this._utilService.onError(error.message);
                        this._changeDetectorRef.markForCheck();
                    });
            } else {
                event.source.checked = !event.source.checked;
                this._changeDetectorRef.markForCheck();
            }
        });
    }
    deleteSelectedseller(id: string): void {
        const dialogRef = this._confirmationService.open(
            this.removeSellerConfirm.value
        );
        // Subscribe to afterClosed from the dialog reference
        dialogRef.afterClosed().subscribe((result) => {
            if (result === 'confirmed') {
                // Delete the user on the server
                this._userService.deleteSeller(id).subscribe(() => {
                    this._utilService.onSuccess('Seller has been deleted successfully.');

                    this._userService.getUsers(
                        this._paginators.first.pageIndex + 1,
                        getPageSize(this._paginators.first),
                        this._sort?.active || 'createdAt',
                        this._sort?.direction || 'desc',
                        this.searchValue,
                        this.tmpQry,
                        this.countBasedFilter
                    ).subscribe();

                    this._changeDetectorRef.markForCheck();
                }, ({ error }) => {
                    this._utilService.onError(error.message);
                    this._changeDetectorRef.markForCheck();
                });
            }
        });
    }
    async openInNewTab(contactId: string) {

        if (!(await this._userSessionService.IsUserExistInSession(contactId))) {
            await this._userSessionService.fetchAndAddImpersonatedUser(contactId);
        }

        const route = `/${contactId}/master/master-catalog?impersonate=1`;
        window.open(route, '_blank');
    }


    refresh(): void {
        this.tmpQry = {};
        this.sellerStatusfromGroup.get('status').setValue(1);
        this.searchInputControl.setValue(null);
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
    transformAvatarUrl(profileImgUrl: string): string {
        if (!profileImgUrl) {
            return profileImgUrl;
        }
        // Replace green background color with primary color
        return profileImgUrl.replace(/background=084f08/gi, 'background=1e3a8a');
    }

    toggleExpand(id: string): void {
        this.expandedSeller =
            this.expandedSeller === id ? null : id;
    }
}
