
import { AmazonService } from '../../../../core/amazon/amazon.service';
import { GeneralSettingService } from '../../../../core/general-setting/general-setting.service';
/* eslint-disable no-restricted-syntax */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
import {
    AfterViewInit,
    ChangeDetectorRef,
    Component,
    HostListener,
    OnInit,
    QueryList,
    TemplateRef,
    ViewChild,
    ViewChildren,
} from '@angular/core';
import {
    FormArray,
    FormBuilder,
    FormControl,
    FormGroup,
    Validators,
} from '@angular/forms';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { ActivatedRoute, Router } from '@angular/router';
import { FuseUtilsService } from '@fuse/services/utils';
import { Inventory } from 'app/core/inventory/inventory.model';
import { InventoryService } from 'app/core/inventory/inventory.service';
import { LocalStorageService } from 'app/core/local/local-storage.service';
import { Pagination } from 'app/core/pagination/pagination.types';
import { Constants } from 'app/shared/constants';
import { getPageSize } from 'app/shared/pagination.util';
import {
    BehaviorSubject,
    Observable,
    Subject,
    debounceTime,
    map,
    merge,
    switchMap,
    takeUntil,
} from 'rxjs';
import * as XLSX from 'xlsx';
import { FuseConfirmationService } from '@fuse/services/confirmation';
import { MatDrawer } from '@angular/material/sidenav';
import { TagService } from 'app/core/tag-setting/tag-setting.service';
import { fuseAnimations } from '@fuse/animations';
import * as Excel from 'exceljs/dist/exceljs.min';
import * as fs from 'file-saver';

import {
    ImageItem,
    ImageSize,
    ThumbnailsPosition,
    Gallery,
    VideoItem,
} from 'ng-gallery';
import { Lightbox } from 'ng-gallery/lightbox';
import { getFileType } from 'app/shared/common';
import { SessionStorageService } from 'app/core/local/session-storage.service';
import { UserSessionsService } from 'app/core/session/user-sessions.service';
import { NavigationService } from 'app/core/navigation/navigation.service';
@Component({
    standalone: false,
    selector: 'app-inventory',
    templateUrl: './master-catalog.component.html',
    styleUrls: ['./master-catalog.component.scss'],
    animations: fuseAnimations,
    // encapsulation: ViewEncapsulation.None,
    // changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MasterCatalogComponent implements OnInit, AfterViewInit {
    @ViewChild('bulletPoint') bulletPoint: TemplateRef<any>;
    @ViewChild('keywords') keywords: TemplateRef<any>;
    @ViewChild('matDrawer', { static: true }) matDrawer: MatDrawer;
    @ViewChildren(MatPaginator) private _paginators: QueryList<MatPaginator>;
    @ViewChild(MatSort) private _sort: MatSort;
    _matDialogRef: MatDialogRef<any>;
    drawerMode: 'side' | 'over';
    headers: { key: string; label: string; sortKey?: string }[] = [
        { key: 'createdAt', label: 'Created', sortKey: 'createdAt' },
        { key: 'main_image_url', label: 'Image' },
        { key: 'title', label: 'Title', sortKey: 'title' },
        { key: 'brand', label: 'Brand', sortKey: 'brand' },
        { key: 'description', label: 'Desc.', sortKey: 'description' },
        { key: 'sku', label: 'Sku', sortKey: 'sku' },
        { key: 'ean', label: 'EAN', sortKey: 'ean' },
        { key: 'tags', label: 'Tags' },
        { key: 'master_stock', label: 'Stock', sortKey: 'master_stock' },
        { key: 'master_price', label: 'Price', sortKey: 'master_price' },
        {
            key: 'bullet_points',
            label: 'Bullet#',
            sortKey: 'bullet_points',
        },
        { key: 'contry_of_origin', label: 'Origin', sortKey: 'contry_of_origin' },
        // {
        //     key: 'is_product_stopped',
        //     label: 'Status',
        //     sortKey: 'is_product_stopped',
        // },
        { key: 'updatedAt', label: 'Updated', sortKey: 'updatedAt' },
    ];
    selectedItems: Set<string> = new Set<string>();
    inventoryFormInput: Observable<Inventory[]>;
    pagination: Pagination;
    bulletPoints: string[] = [];
    tooltip = Constants.inventoryDetails;
    updateStatusConfirm: FormGroup;
    searchInputControl: FormControl = new FormControl();
    tag: FormControl = new FormControl();
    searchValue: any = '';
    pageLimit: number = Constants.pageLimit;
    tmpQry: object = {};
    isLoading: boolean = false;
    selectedFile: File;
    fileNM: string;
    fileControl = new FormControl('', Validators.required);
    isDisableFlow: boolean = false;
    tagList: any[] = [];
    selectedMarketplace: any;
    selectedValue: any;
    selectedSeller: any;
    allMarketplaces = Constants.amazonMarketplaces;
    selectedMarketplaceValue: string;
    userInfo: any;
    inventoryId: any;
    btnDisable: boolean = false;
    id: any = '';
    sellerSetting: any;
    disableDownload: boolean = false;
    tagId: string = '';
    unpublishForm: FormGroup;
    selectedKeywords: string[] = [];
    taglistLoader: boolean;
    filterTagList: any[];
    getFileType = getFileType;
    imporsonatePageId: any;
    rolePermission: any = {};
    isSuperAdmin: boolean = false;
    // Manual Add Form Properties
    manualAddForm: FormGroup;
    isAddingProduct: boolean = false;
    private _unsubscribeAll: Subject<any> = new Subject<any>();

    constructor(
        private _inventoryService: InventoryService,
        private _tagService: TagService,
        private _changeDetectorRef: ChangeDetectorRef,
        private _matDialog: MatDialog,
        private _router: Router,
        private _utilService: FuseUtilsService,
        private _confirmationService: FuseConfirmationService,
        private unpublisfb: FormBuilder,
        private _generalSettingService: GeneralSettingService,
        public gallery: Gallery,
        public lightbox: Lightbox,
        private _userSessionService: UserSessionsService,
        private _navigationService: NavigationService
    ) {
        // Initialize manual add form
        this.manualAddForm = this.unpublisfb.group({
            title: ['', [
                Validators.required,
                Validators.maxLength(100)
            ]],
            brand: ['', [
                Validators.required,
                Validators.maxLength(20)
            ]],
            sku: ['', [
                Validators.required,
                Validators.maxLength(10)
            ]],
            asin: ['', [
                Validators.maxLength(10),
                Validators.pattern('^[a-zA-Z0-9]{10}$') // Enforces exactly 10 alphanumeric characters/digits
            ]],
            description: ['', [
                Validators.required,
                Validators.maxLength(400)
            ]],
            main_image_url: ['', Validators.pattern('https?://.+')],
            images: [''],
            bullet_points: [''],
            ean: [''],
            contry_of_origin: [''],
            master_stock: [0, [
                Validators.min(0),
                this.maxDigitsValidator(10) // Restricts input to maximum 10 digits total
            ]],
            master_price: [0, [
                Validators.min(0),
                this.maxDigitsValidator(10) // Limits whole numbers to 10 digits max
            ]]
        });
    }
    maxDigitsValidator(maxDigits: number = 10) {
        return (control: any) => {
            const value = control.value !== null && control.value !== undefined ? String(control.value) : '';

            // Extract only the integer digits before any decimal point
            const integerPart = value.split('.')[0];
            const digitsOnly = integerPart.replace(/\D/g, '');

            if (digitsOnly.length > maxDigits) {
                // Cleanly slice down to allowed digits and re-attach decimal part if it exists
                const decimalPart = value.split('.')[1];
                const truncatedValue = digitsOnly.slice(0, maxDigits) + (decimalPart !== undefined ? '.' + decimalPart : '');

                // Update form state silently to prevent loop issues
                control.setValue(truncatedValue, { emitEvent: false });

                return { maxDigits: { required: maxDigits, actual: digitsOnly.length } };
            }
            return null;
        };
    }
    ngOnInit(): void {
        this.isSuperAdmin = this._navigationService.isSuperAdmin;
        this._navigationService.sellerRoleData$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((data) => {
                this.rolePermission = {};
                this.rolePermission = this._navigationService.getPermissionByRoute(data, this._router.url);
                this._changeDetectorRef.markForCheck();
            });

        this._navigationService.userRoleData
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((data) => {
                if (!this.rolePermission || !Object.keys(this.rolePermission).length) {
                    this.rolePermission = this._navigationService.getPermissionByRoute(data, this._router.url);
                    this._changeDetectorRef.markForCheck();
                }
            });
        this.getTheActiveTagList();
        this.userInfo = this._userSessionService.getCurrentUser();
        const user = this._userSessionService.getCurrentUser();
        if (!user) return;
        this.userInfo = user;
        this._changeDetectorRef.markForCheck();
        this._userSessionService.currentSellerId$.subscribe((data) => {
            this.imporsonatePageId = data;
        });
        this._generalSettingService.getSettingBySellerId(user.id);
        this._generalSettingService.sellerSetting$.subscribe((setting) => {
            this.sellerSetting = setting;
        });
        this.unpublishForm = this.unpublisfb.group({
            checkboxes: this.unpublisfb.array([]),
        });
        this.updateStatusConfirm = this._utilService.confirmMessage(
            'Update Status',
            'Are you sure you want to update status?',
            'Yes'
        );
        this._changeDetectorRef.markForCheck();
        this.getUserData();
        this._inventoryService.pagination$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((pagination: Pagination) => {
                // Update the pagination
                this.pagination = pagination;
                this._changeDetectorRef.markForCheck();
            });

        this.searchInputControl.valueChanges
            .pipe(
                takeUntil(this._unsubscribeAll),
                debounceTime(300),
                switchMap((query) => {
                    this.isLoading = true;
                    this.searchValue = query.trim();
                    return this._inventoryService.getAllInventoryByseller(
                        this.userInfo.id,
                        1,
                        (this.pageLimit =
                            this._paginators.first.pageSize),
                        'createdAt',
                        'desc',
                        this.searchValue,
                        this.tmpQry
                    );
                }),
                map(() => {
                    this.isLoading = false;
                })
            )
            .subscribe();
        // this.updateInventoryProductTagBySeller()
    }

    ngAfterViewInit(): void {
        // this.OpenAddProductPopup(this.addProductTemplate, 'add');
        this._paginators.changes.subscribe(() => {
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
                            return this._inventoryService.getAllInventoryByseller(
                                this.userInfo.id,
                                this._paginators.first.pageIndex +
                                1,
                                this._paginators.first.pageSize,
                                this._sort.active,
                                this._sort.direction,
                                this.searchValue,
                                this.tmpQry
                            );
                        }),
                        map(() => {
                            this.isLoading = false;
                        })
                    )
                    .subscribe();
            }
        });
    }

    getMarketplaces(marketplaceIds: string[]): any {
        return this.allMarketplaces.filter(marketplace =>
            marketplaceIds.includes(marketplace.id)
        );
    }

    unpublishSelected(): void {
        const selectedIds = Array.from(this.selectedItems); // Convert Set to Array
        this._inventoryService
            .updateProductListing(this.userInfo.id, selectedIds)
            .subscribe({
                next: () => {
                    this._utilService.onSuccess(
                        'Unpublish the selected items successfully'
                    );
                    // Reset selection after successful unpublish
                    this.selectedItems.clear();
                    this.fetchInventoryBySeller(this.userInfo.id);
                    this._changeDetectorRef.markForCheck();
                },
                error: (err) => {
                    this._utilService.onError(
                        'Something went wrong please try again  later'
                    );
                    console.error('Error unpublishing:', err);
                },
            });
    }
    // Handle checkbox changes and maintain a list of selected IDs
    onCheckboxChange(event: any, id: string): void {
        if (event.checked) {
            this.selectedItems.add(id); // Add item to the selection set
        } else {
            this.selectedItems.delete(id); // Remove item from the selection set
        }
    }

    isAllSelected = this._inventoryService.inventorySetting$.pipe(
        map(inventories => (inventories?.length ?? 0) > 0 && this.selectedItems.size === (inventories?.length ?? 0))
    );

    // Toggle Select All
    toggleSelectAll(event: any): void {
        this._inventoryService.inventorySetting$.subscribe((inventories) => {
            if (event.checked) {
                this.selectedItems = new Set(inventories.map(item => item._id));
            } else {
                this.selectedItems.clear();
            }
        });
    }

    // Check if any checkbox is selected
    anySelected(): boolean {
        return this.selectedItems.size > 0;
    }
    getUserData(): void {
        const id = this.userInfo ? this.userInfo.id : null;
        if (id) {
            this.fetchInventoryBySeller(id);
        }
    }

    fetchInventoryBySeller(id: string): void {
        this._inventoryService
            .getAllInventoryByseller(
                id,
                1,
                (this.pageLimit = this._paginators ? this._paginators.first.pageSize : this.pageLimit),
                'createdAt',
                'desc',
                this.searchValue,
                this.tmpQry
            )
            .subscribe((response) => {
                this.inventoryFormInput =
                    this._inventoryService.inventorySetting$;

                const checkboxesArray = this.unpublishForm.get(
                    'checkboxes'
                ) as FormArray;
                checkboxesArray.clear(); // Clear previous controls

                if (response?.data && Array.isArray(response.data)) {
                    response.data.forEach(() => {
                        checkboxesArray.push(new FormControl(false)); // Add a FormControl for each item
                    });
                }

                this._changeDetectorRef.markForCheck();
            });
    }
    updateInventoryProductTagBySeller(): void {
        this.tmpQry['masterIds'] = [...this.selectedItems];
        this._inventoryService
            .updateTagsOfAllInventoryProductByseller(
                this.searchValue,
                this.tmpQry,
                Array.isArray(this.tagId) ? this.tagId.join(',') : this.tagId
            )
            .subscribe(
                () => {
                    this.selectedItems.clear();
                    this._utilService.onSuccess(
                        'Tags has been added successfully'
                    );
                    this._changeDetectorRef.markForCheck();
                    this.fetchInventoryBySeller(this.userInfo.id); // Refresh inventory
                    this.closeUpdateDialog(); // Close the dialog
                },
                ({ error }) => {
                    this._utilService.onError(error.message);
                    this._changeDetectorRef.markForCheck();
                }
            );
    }


    onSearchSeller(): any {
        this.searchValue = this.searchValue ? this.searchValue.trim() : '';
        return this._inventoryService
            .getAllInventoryByseller(
                this.userInfo.id,
                1,
                getPageSize(this._paginators?.first),
                'createdAt',
                'desc',
                this.searchValue,
                this.tmpQry
            )
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe(() => {
                this._changeDetectorRef.markForCheck();
            });
    }

    getTheActiveTagList() {
        this.taglistLoader = true;
        this._tagService.getAllTagListWithoutPagenation().subscribe({
            next: (data) => {
                this.taglistLoader = false;
                if (data?.data && Array.isArray(data?.data)) {
                    this.tagList = data?.data;
                }
            },
            error: (error) => {
                this.taglistLoader = false;
                console.error('Error fetching tag list:', error);
            },
        });
    }

    onChangeSellerReference(seller: any): void {
        if (seller) {
            this.tmpQry['seller_id'] = seller;
        } else {
            delete this.tmpQry['seller_id'];
        }
        this.onSearchSeller();
    }

    goBack(): void {
        window.history.back();
    }

    refresh() {
        const fieldsToReset = ['tag', 'status', 'masterIds'];
        this.searchInputControl.setValue('');
        this.tag.setValue('');
        fieldsToReset.forEach(field => (this.tmpQry[field] = ''));
    }

    /**
     * Save and close
     */
    saveAndClose(): void {
        this.fileNM = '';
        this.selectedFile = null;
        this.fileControl.reset();
        this._matDialogRef.close();
    }

    closeDialog(): void {
        this.fileNM = ''; // Clear the file name
        this.selectedValue = null; // Clear selected portal
        this.selectedMarketplaceValue = null;
        this._matDialogRef.close();
        this.disableDownload = false;
    }

    onFileUpload(event): any {
        this.selectedFile = event.target.files[0];
        this.fileNM = this.selectedFile.name;

        const fileExtension = this.selectedFile.name
            .split('.')
            .pop()
            .toLowerCase();
        if (fileExtension !== 'xlsx') {
            this._utilService.onError(
                'Please select an Excel file (.xlsx or .xls).'
            );
            this.fileNM = '';
            this._changeDetectorRef.markForCheck();
            return;
        }
        const readers = new FileReader();
        readers.onload = () => {
            const binaryData = readers.result as string;
            this.parseExcel(binaryData);
        };
        readers.readAsBinaryString(this.selectedFile);
    }

    parseExcel(binaryData: string): void {
        const workbook = XLSX.read(binaryData, { type: 'binary' });
        const sheetNames = workbook.SheetNames;
    }

    OpenImportPopup(importFormTemplate: TemplateRef<any>): any {
        this.fileNM = '';
        this.selectedFile = null;
        this.fileControl.reset();
        this._matDialogRef = this._matDialog.open(importFormTemplate, {
            hasBackdrop: true,
        });
    }

    /**
     * Open manual add product popup
     */
    OpenManualAddPopup(manualAddTemplate: TemplateRef<any>): any {
        // Reset form
        this.manualAddForm.reset();
        this.isAddingProduct = false;

        this._matDialogRef = this._matDialog.open(manualAddTemplate, {
            hasBackdrop: true,
        });
    }

    /**
     * Add product manually
     */
    addProductManually(): void {
        if (this.manualAddForm.invalid) {
            return;
        }

        this.isAddingProduct = true;

        const formValue = this.manualAddForm.value;

        // Process the form data to match the expected format
        const productData = {
            title: formValue.title,
            brand: formValue.brand,
            sku: formValue.sku,
            asin: formValue.asin,
            description: formValue.description,
            main_image_url: formValue.main_image_url,
            images: formValue.images ? formValue.images.split(',').map((url: string) => url.trim()) : [],
            bullet_points: formValue.bullet_points ? formValue.bullet_points.split('|||').map((point: string) => point.trim()) : [],
            ean: formValue.ean,
            contry_of_origin: formValue.contry_of_origin,
            master_stock: formValue.master_stock || 0,
            master_price: formValue.master_price || 0,
            seller_id: this.userInfo.id,
            import_from: 'manual'
        };

        // Call the service to add the product
        this._inventoryService.addProductManually(productData).subscribe({
            next: (response) => {
                this.isAddingProduct = false;
                this.closeDialog();
                this.fetchInventoryBySeller(this.userInfo.id);
                this._utilService.onSuccess('Product added successfully.');
                this._changeDetectorRef.markForCheck();
            },
            error: (err) => {
                this.isAddingProduct = false;
                this._changeDetectorRef.markForCheck();
                this._utilService.onError(
                    err.error.message ||
                    'Something went wrong while adding the product. Please try again.'
                );
            },
        });
    }

    importInventoryFile(): void {
        this.isDisableFlow = true;
        const uploadFormData = new FormData();
        uploadFormData.append('file', this.selectedFile);

        // Call the service to upload the file with seller_id
        this._inventoryService.saveCatalogDataWithFile(uploadFormData).subscribe({
            next: () => {
                this.isDisableFlow = false;
                this.fileNM = '';
                this.closeDialog();
                this.fetchInventoryBySeller(this.userInfo.id);
                this._utilService.onSuccess('File uploaded successfully.');
                this._changeDetectorRef.markForCheck();
            },
            error: (err) => {
                this.fileNM = '';
                this.selectedFile = null;
                this.isDisableFlow = false;
                this._changeDetectorRef.markForCheck();
                this._utilService.onError(
                    err.error.message ||
                    'Something went wrong. Please try again.'
                );
            },
        });
    }


    downloadSampleFile() {
        this.triggerFileDownload('assets/sample-file/sample_product_catalog_data.xlsx');
    }

    onClickFilter(field: string, value: any): void {
        if (value === null) {
            value = '';
        }
        this.tmpQry[field] = value;
        this.fetchInventoryBySeller(this.userInfo.id);
    }

    onSubmitTagForm() {
        if (this.tagId !== null) {
            this.updateInventoryProductTagBySeller();
        } else {
            this._utilService.onError('Please select atleast one Tag');
        }
    }

    openBulletPointsPopup(bulletPoints: string[]) {
        this._matDialog.open(this.bulletPoint);
        this.bulletPoints = bulletPoints.flat();
    }
    openKeywordsPopup(keywords: { tag: string; _id: string }[]) {
        this._matDialog.open(this.keywords);
        this.selectedKeywords = keywords.map(i => i.tag);
    }

    flateAndFetchBulletsPoints = (bulletPoints: string[], index: number) =>
        bulletPoints.flat()[index];

    closePopup() {
        this._matDialog.closeAll();
        this.bulletPoints = [];
    }

    filterTagData(searchTerm: string): void {
        if (!this.tagList || !Array.isArray(this.tagList)) {
            return;
        }

        if (searchTerm && searchTerm.trim() !== '') {
            this.filterTagList = this.tagList.filter(item =>
                item.status === 1 && item.tag.toLowerCase().includes(searchTerm.toLowerCase())
            );
        } else {
            this.filterTagList = [...this.tagList.filter(item => item.status === 1)]; // Reset list
        }
    }

    triggerEvent(): void {
        this.filterTagList = [...this.tagList.filter(item =>
            item.status === 1)];
    }

    addUpdateSelectedMasterInventory(id: any, flag: string): any {
        this.updateStatusConfirm = this._utilService.confirmMessage(
            flag === 'master_stock' ? 'Sync stock in Amazon' : 'Sync price in Amazon',
            flag === 'master_stock'
                ? 'Are you sure you want to sync this stock in Amazon marketplaces?'
                : 'Are you sure you want to sync this price in the Amazon source marketplace?',
            'Yes'
        );
        const dialogRef = this._confirmationService.open(
            this.updateStatusConfirm.value
        );
        let stock: any = document.getElementById(`stock_${id}`);
        stock = stock ? stock.value : 0;

        let price: any = document.getElementById(`price_${id}`);
        price = price ? price.value : 0;
        const updateData = { stock, price, flag };

        dialogRef.afterClosed().subscribe((result) => {
            if (result === 'confirmed') {
                updateData['sync_amz'] = true;
            }
            if (id) {
                // Update existing inventory item
                this._inventoryService
                    .updateMasterInventoryData(id, updateData)
                    .subscribe(
                        () => {
                            this.btnDisable = false;
                            this.isLoading = false;
                            this._utilService.onSuccess(
                                'Inventory has been updated successfully.'
                            );
                            this.fetchInventoryBySeller(this.userInfo.id); // Refresh inventory
                        },
                        ({ error }) => {
                            this.btnDisable = false;
                            this.isLoading = false;
                            this._utilService.onError(error.message);
                        }
                    );
            }
            this._changeDetectorRef.markForCheck();
        });
    }

    closeUpdateDialog(): void {
        this._matDialog.closeAll();
        this.fileControl.reset();
        this.tagId = null;
    }

    stopScrollingWheel(e): any {
        return e.target.blur();
    }

    getStatus(is_product_stopped: any): boolean {
        if (is_product_stopped) {
            return false;
        } else {
            return true;
        }
    }

    // navigateToSettings(): void {
    //     // Close the popup
    //     this.closeDialog();
    //     // Navigate to Amazon settings
    //     this._router.navigate(['/master/general-setting']);
    // }
    // productStop(event, id: string): void {
    //     const dialogRef = this._confirmationService.open(
    //         this.updateStatusConfirm.value
    //     );
    //     dialogRef.afterClosed().subscribe((result) => {
    //         if (result === 'confirmed') {
    //             this._inventoryService
    //                 .changeProductStopStatus(id, {
    //                     is_product_stopped: event.source.checked ? false : true,
    //                     flag: 'master',
    //                 })
    //                 .subscribe(
    //                     () => {
    //                         this._changeDetectorRef.markForCheck();
    //                         this._utilService.onSuccess(
    //                             'Product enable/disable successfully!'
    //                         );
    //                         // this.fetchInventoryBySeller(this.userInfo.id);
    //                     },
    //                     (error) => {
    //                         this._utilService.onError(error.message);
    //                         this._changeDetectorRef.markForCheck();
    //                     }
    //                 );
    //         } else {
    //             event.source.checked = !event.source.checked;
    //             this._changeDetectorRef.markForCheck();
    //         }
    //     });
    // }

    OpenConfirmationPopup(): any {
        this.updateStatusConfirm = this._utilService.confirmMessage(
            'Sync in amazon',
            'Are you sure you want to sync these products in amazon?',
            'Yes'
        );

        const dialogRef = this._confirmationService.open(
            this.updateStatusConfirm.value
        );
        dialogRef.afterClosed().subscribe((result) => {
            if (result === 'confirmed') {
                this.moveAndSyncInAmazon();
            } else {
                this._changeDetectorRef.markForCheck();
            }
        });
    }
    OpenAddTagConfirmationPopup(updateProductTemplate: TemplateRef<any>): any {
        this.tagId = null;
        // Open the dialog
        this._matDialogRef = this._matDialog.open(updateProductTemplate, {
            hasBackdrop: true,
        });
    }
    onBackdropClicked(): void {
        // Go back to the list
        // this._router.navigate(['./'], { relativeTo: this._activatedRoute });

        // Mark for check
        this._changeDetectorRef.markForCheck();
    }

    @HostListener('keydown', ['$event'])
    onKeydown(event: KeyboardEvent) {
        if (event.key === 'Enter') {
            event.preventDefault(); // Prevent the default form submission behavior
        }
    }

    removeTagsFromPerticularProducts(id: string) {
        this._inventoryService.removeTagsFromProduct(id).subscribe(
            (t: any) => {
                if (t.status === 200) {
                    this._utilService.onSuccess(
                        t?.message || 'Tag removed Successfully'
                    );
                    this.fetchInventoryBySeller(this.userInfo.id);
                } else {
                    this._utilService.onError(
                        t?.message || 'Something went wrong'
                    );
                }
            },
            ({ error }) => {
                this._utilService.onError(
                    'Error Occuring while the Removing Tag '
                );
                console.error('Error ', error);
            }
        );
    }
    /* 24.01 */
    commonMapAndConcate(item: any[]) {
        return item.map(i => i.tag).join(',');
    }

    exportexcel(): void {
        this.isLoading = true;
        const workbook = new Excel.Workbook();
        const worksheet = workbook.addWorksheet();
        const header = ['Sku', 'EAN', 'ASIN', 'Price', 'Stock', 'Image', 'Title', 'Brand', 'Bullet point', 'Country Of Origin', 'Description', 'Color', 'Tag'];

        const headerRow = worksheet.addRow(header);
        headerRow.height = 45;

        headerRow.eachCell({ includeEmpty: true }, (cell) => {
            cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'C5E5FB' },
                width: '4.22 cm'
            };
            cell.border = {
                top: { style: 'thin' },
                left: { style: 'thin', innerWidth: 2 },
                bottom: { style: 'thin' },
                right: { style: 'thin' },
            };
            cell.font = {
                family: 2,
                bold: true,
            };
            cell.alignment = {
                vertical: 'middle',
                horizontal: 'center',
                wrapText: true,
            };
        });


        this._inventoryService.getAllInventoryByseller(
            this.userInfo.id,
            1,
            getPageSize(this._paginators?.first),
            'createdAt',
            'desc',
            this.searchValue,
            this.tmpQry
        ).subscribe((response) => {
            const catalogData = response.data;
            catalogData.forEach((item) => {
                worksheet.addRow([
                    item.sku,
                    item.ean,
                    item.asin,
                    item.master_price,
                    item.master_stock,
                    item.main_image_url,
                    item.title,
                    item.brand,
                    item.bullet_points && Array.isArray(item.bullet_points) ? item.bullet_points.join(' ||| ') : '',
                    item.contry_of_origin,
                    item.description,
                    item.color,
                    item.tags ? this.commonMapAndConcate(item.tags) : '',
                ]);
            });
            workbook.xlsx.writeBuffer().then((data) => {
                const blob = new Blob([data], {
                    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                });
                fs.saveAs(blob, 'catalogData' + '.xlsx');
            });
        },
            ({ error }) => this._utilService.onError(error.message)
        );
    }


    getTagsTooltip(tags: any): string {
        if (!Array.isArray(tags)) {
            return ''; // Return empty string if tags is not an array
        }
        return tags
            .map(tag => (typeof tag === 'object' && tag?.tag ? tag.tag : tag))
            .join(',');
    }

    stripHtml(html: string): string {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return doc.body.textContent || '';
    }

    moveAndSyncInAmazon(): void {
        const selectedIds = Array.from(this.selectedItems);
        this._inventoryService
            .moveAndSyncInAmazon(selectedIds)
            .subscribe(
                () => {
                    this._utilService.onSuccess(
                        'Processing for amazon'
                    );
                    this._changeDetectorRef.markForCheck();
                    this.fetchInventoryBySeller(this.userInfo.id);
                    this.selectedItems.clear();
                },
                ({ error }) => {
                    this._utilService.onError(error.message);
                    this._changeDetectorRef.markForCheck();
                }
            );
    }

    handleLightBoxProduct(images: string[] | string): void {
        const galleryItems: ImageItem[] = [];
        if (Array.isArray(images)) {
            images.forEach((item) => {
                const filetypes = this.getFileType(item);
                if (filetypes === 'image') {
                    galleryItems.push(
                        new ImageItem({
                            src: item,
                            thumb: item,
                        })
                    );
                } else if (filetypes === 'video') {
                    galleryItems.push(
                        new VideoItem({
                            src: item,
                            thumb: item,
                            autoplay: true,
                            loop: true

                        })
                    );
                }
            });
        } else if (typeof images === 'string') {
            const filetypes = this.getFileType(images);
            if (filetypes === 'image') {
                galleryItems.push(
                    new ImageItem({
                        src: images,
                        thumb: images,
                    })
                );
            } else if (filetypes === 'video') {
                galleryItems.push(
                    new VideoItem({
                        src: images,
                        thumb: images,
                        autoplay: true,
                        loop: true,
                    })
                );
            }
        }

        // ✅ Load images into the gallery
        const lightboxRef = this.gallery.ref('lightbox');

        lightboxRef.setConfig({
            imageSize: ImageSize.Contain,
            thumbPosition: ThumbnailsPosition.Bottom,
        });

        lightboxRef.load(galleryItems);
        this.lightbox.open(0);
    }

    private triggerFileDownload(filePath: string) {
        const link = document.createElement('a');
        link.href = filePath;
        link.download = filePath.split('/').pop() || 'default-filename';
        link.click();
    }
    /**
    * trackBy function
    */
    trackByFn(index: number, item: any): any {
        return item && item._id ? item._id : index;
    }

}
