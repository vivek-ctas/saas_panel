import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSort } from '@angular/material/sort';
import { Observable, Subject, debounceTime, merge, of, switchMap, takeUntil } from 'rxjs';
import { MatPaginator } from '@angular/material/paginator';
import { Constants, } from 'app/shared/constants';
import { getPageSize } from 'app/shared/pagination.util';
import { FuseConfirmationService } from '@fuse/services/confirmation';
import { Pagination } from 'app/core/pagination/pagination.types';
import { BannedService } from 'app/core/banned/banned.service';
import { Asin, Keyword } from 'app/core/banned/banned.types';
import { AmazonService } from 'app/core/amazon/amazon.service';
import { FuseUtilsService } from '@fuse/services/utils';
import { NavigationService } from 'app/core/navigation/navigation.service';

@Component({
    standalone: false,
    selector: 'app-banned',
    templateUrl: './banned.component.html',
    styleUrls: ['./banned.component.scss']
})
export class BannedComponent implements OnInit {
    @ViewChild('asinTemplate') asinTemplate: TemplateRef<any>;
    @ViewChild('keywordTemplate') keywordTemplate: TemplateRef<any>;
    @ViewChild('commentTemplate') commentTemplate: TemplateRef<any>;
    @ViewChild(MatPaginator) private _paginator: MatPaginator;
    @ViewChild(MatPaginator) private _paginator_keyword: MatPaginator;
    @ViewChild(MatSort) private _sort: MatSort;
    @ViewChild(MatSort) private _sort_keyword: MatSort;
    isLoading: boolean = false;
    isLoading1: boolean = false;
    selectedAsinId: string = '';
    selectedKeywordId: string = '';
    asinForm: FormGroup;
    keywordForm: FormGroup;
    asin_list: Observable<Asin[]> = of([]);
    keyword_list: Observable<Keyword[]> = of([]);
    pagination: Pagination;
    keywordPagination: Pagination;
    removeConfirm: FormGroup;
    searchValue: any = '';
    selectedFile: File;
    pageLimit: number = Constants.pageLimit;
    searchInputControl: FormControl = new FormControl();
    searchInput1Control: FormControl = new FormControl();
    comment: FormControl = new FormControl('', Validators.required);
    selectedMarketplaceId: string;
    filterQry: any = {};
    permission: any = {};
    isSuperAdmin: boolean = false;
    event: any;
    keywordEvent: any;
    private _unsubscribeAll: Subject<any> = new Subject<any>();
    constructor(
        private _matDialog: MatDialog,
        private _bannedService: BannedService,
        // private _fileDownloadService: FileDownloadService,
        private _changeDetectorRef: ChangeDetectorRef,
        private _formBuilder: FormBuilder,
        private _amazonService: AmazonService,
        private _utilService: FuseUtilsService,
        private _confirmationService: FuseConfirmationService,
        private _navigationService: NavigationService,
    ) { }

    ngOnInit(): void {
        this.isSuperAdmin = this._navigationService.isSuperAdmin;
        this._navigationService.sellerRoleData$.subscribe((data) => {
            this.permission = this._navigationService.getPermissionByRoute(data, '/master/amazon/compliance');
        });
        this._navigationService.userRoleData.subscribe((data) => {
            if (!this.permission || !Object.keys(this.permission).length) {
                this.permission = this._navigationService.getPermissionByRoute(data, '/master/amazon/compliance');
            }
        });
        this._amazonService.selectedMarketplaceId$.subscribe((id) => {
            this.selectedMarketplaceId = id;
            this.filterQry['marketplaceId'] = this.selectedMarketplaceId;
            this.asinList();
            this.keywordList();
        });
        // Initial load to ensure data loads on page load
        // this.asinList();
        // this.keywordList();
        this.removeConfirm = this._formBuilder.group({
            title: 'Remove ASIN from banned',
            message: 'Are you sure you want to release the ASIN to sync and remove from banned?',
            icon: this._formBuilder.group({
                show: true,
                name: 'heroicons_outline:exclamation',
                color: 'warn',
            }),
            actions: this._formBuilder.group({
                confirm: this._formBuilder.group({
                    show: true,
                    label: 'Remove',
                    color: 'warn',
                }),
                cancel: this._formBuilder.group({
                    show: true,
                    label: 'Cancel',
                }),
            }),
            dismissible: true,
        });

        this.asinForm = new FormGroup({
            asin: new FormControl('', [
                Validators.required,
                Validators.maxLength(10),
                Validators.pattern('^[a-zA-Z0-9]{10}$')
            ]),
            comment: new FormControl('', [
                Validators.required,
                Validators.maxLength(200)
            ]),
        });
        this.asin_list = this._bannedService.asin$;
        // this.asinList();
        this.keywordForm = new FormGroup({
            keyword: new FormControl('', [
                Validators.required,
                Validators.maxLength(20)
            ]),
            comment: new FormControl('', [
                Validators.required,
                Validators.maxLength(200)
            ]),
        });
        this.keyword_list = this._bannedService.keyword$;
        // this.keywordList();

        this._bannedService.pagination$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((pagination: Pagination) => {
                this.pagination = pagination;
            });
        this._bannedService.key_pagination$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((pagination: Pagination) => {
                this.keywordPagination = pagination;
            });

        this.searchInputControl.valueChanges
            .pipe(
                takeUntil(this._unsubscribeAll),
                debounceTime(300),
                switchMap((query) => {
                    this.searchValue = query;
                    return this._bannedService.asinList(
                        1,
                        (this.pageLimit = this._paginator.pageSize),
                        'createdAt',
                        'desc',
                        this.searchValue,
                        this.filterQry
                    );
                })
            )
            .subscribe();

        this.searchInput1Control.valueChanges
            .pipe(
                takeUntil(this._unsubscribeAll),
                debounceTime(300),
                switchMap((query) => {
                    this.searchValue = query;
                    return this._bannedService.keywordList(
                        1,
                        (this.pageLimit = this._paginator.pageSize),
                        'createdAt',
                        'desc',
                        this.searchValue,
                        this.filterQry
                    );
                })
            )
            .subscribe();
    }

    /**
     * Open compose dialog
     */
    addUpdateAsin(selectedAsinId): void {
        // Open the dialog
        this.selectedAsinId = selectedAsinId ? selectedAsinId : '';
        this._matDialog.open(this.asinTemplate);
        if (selectedAsinId) {
            this._bannedService.getAsinById(selectedAsinId).subscribe((data: any) => {
                this.asinForm.patchValue(data.data);
            });
        } else {
            this.asinForm.reset();
        }
    }

    openCommentDialog(): void {
        this._matDialog.open(this.commentTemplate);
    }

    saveFileData(): void {
        if (this.comment.valid) {
            this.OnUploadFile();
        }
    }

    closeDialog(): void {
        this._matDialog.closeAll();
    }

    createAsin(): void {
        if (this.asinForm.invalid) { return; }

        const { asin, comment } = this.asinForm.value;
        const asinList = asin.split(',').map(a => a.trim());

        if (asinList.some(a => a.length < 10)) {
            this._utilService.onError('ASIN not valid from list, please check again!');
            this._changeDetectorRef.markForCheck();
            return;
        }

        this._bannedService.bannedAsin({
            asinList,
            comment,
            marketplace_id: this.selectedMarketplaceId
        }).subscribe({
            next: () => {
                this._utilService.onSuccess('ASIN has been banned successfully.');
                this.asinList();
                this.closeDialog();
            },
            error: () => {
                this._utilService.onError('Failed to ban ASIN. Please try again.');
            },
            complete: () => this._changeDetectorRef.markForCheck(),
        });
    }


    updateAsin(): void {
        if (this.asinForm.invalid) {
            return;
        }
        this._bannedService.updateAsinById(this.selectedAsinId, this.asinForm.value).subscribe({
            next: (res) => {
                this._utilService.onSuccess('Asin has been updated successfully.');
                this._changeDetectorRef.markForCheck();
                this.asinList();
                this.closeDialog();
            },
            error: (e) => {

            }
        });
    }

    asinList(): void {
        this.isLoading = true;
        this._bannedService.asinList(this._paginator?.pageIndex || 1, this._paginator?.pageSize || 100, 'createdAt', 'desc', this.searchValue, this.filterQry).subscribe({
            next: () => {
                this.isLoading = false;
            },
            error: (e) => {
            }
        });
    }


    deleteAsin(selectedAsinId): void {
        const dialogRef = this._confirmationService.open(
            this.removeConfirm.value
        );

        dialogRef.afterClosed().subscribe((result) => {
            if (result === 'confirmed') {
                // Delete the user on the server
                this._bannedService.deleteAsinById(selectedAsinId).subscribe({
                    next: () => {
                        this.asinList();
                        this._changeDetectorRef.markForCheck();
                        this._utilService.onSuccess('Asin has been released successfully!');
                    },
                    error: (err) => {
                        this._utilService.onError(err.error.message);
                    },
                });
            }
        });
    }

    onFileUpload(event): any {
        this.selectedFile = event.target.files[0];
        if (this.selectedFile.type !== 'text/plain') {
            this._utilService.onError('Please select only TXT file');
            this._changeDetectorRef.markForCheck();
            return;
        }

        const readers = new FileReader();
        readers.readAsDataURL(this.selectedFile);
        this.openCommentDialog();
        // this.OnUploadFile();
    }

    OnUploadFile(): void {
        const uploadFormData = new FormData();
        uploadFormData.append('file', this.selectedFile);
        uploadFormData.append('comment', this.comment.value);

        this._bannedService
            .importAsin(uploadFormData)
            .subscribe((data: any) => {
                this._utilService.onSuccess('File imported successfully.');
                this.asinList();
                this.closeDialog();
                this._changeDetectorRef.markForCheck();
            });
    }

    // downloadFile(): void {
    //     this._fileDownloadService.dynamicDownloadTxt(AsinList, 'Asin');
    // }


    keywordList(): void {
        this.isLoading1 = true;
        this._bannedService.keywordList(this._paginator_keyword?.pageIndex || 1,
            this._paginator_keyword?.pageSize || 100, 'createdAt', 'desc', this.searchValue, this.filterQry).subscribe({
                next: () => {
                    this.isLoading1 = false;
                },
                error: (e) => {
                }
            });
    }

    /**
     * Open compose dialog
     */
    addUpdateKeyword(selectedKeywordId): void {
        // Open the dialog
        this.selectedKeywordId = selectedKeywordId ? selectedKeywordId : '';
        this._matDialog.open(this.keywordTemplate);
        if (selectedKeywordId) {
            this._bannedService.getKeywordById(selectedKeywordId).subscribe((data: any) => {
                this.keywordForm.patchValue(data.data);
            });
        } else {
            this.keywordForm.reset();
        }
    }

    createKeyword(): void {
        if (this.keywordForm.invalid) {
            return;
        }
        const formData = this.keywordForm.value;

        this._bannedService.createKeyword({
            keyword: formData.keyword,
            comment: formData.comment, marketplaceId: this.selectedMarketplaceId
        }).subscribe({
            next: (res) => {
                this._utilService.onSuccess('Keyword has been added successfully.');
                this._changeDetectorRef.markForCheck();
                this.keywordList();
                this.closeDialog();
            },
            error: (e) => {
                this._utilService.onError(e.error.message);

            }
        });
    }

    updateKeyword(): void {
        if (this.keywordForm.invalid) {
            return;
        }
        this._bannedService.updateKeywordById(this.selectedKeywordId, this.keywordForm.value).subscribe({
            next: (res) => {
                this._utilService.onSuccess('Keyword has been updated successfully.');
                this._changeDetectorRef.markForCheck();
                this.keywordList();
                this.closeDialog();
            },
            error: (e) => {
                this._utilService.onError(e.error.message);

            }
        });
    }


    deleteKeyword(selectedKeywordId: string): void {
        this.removeConfirm.patchValue({
            title: 'Remove Keyword',
            message: 'Are you sure you want to remove Keyword details permanently?',
            actions: {
                confirm: { label: 'Remove' }
            }
        });

        const dialogRef = this._confirmationService.open(
            this.removeConfirm.value
        );

        dialogRef.afterClosed().subscribe((result) => {
            if (result === 'confirmed') {
                // Delete the user on the server
                this._bannedService.deleteKeywordById(selectedKeywordId).subscribe({
                    next: (res: any) => {
                        if (res.isWarn) {
                            this._confirmationService
                                .open({
                                    title: 'Alert',
                                    message: res.message + '\n AND Keyword has been release successfully!',
                                    icon: { show: true, color: 'info' },
                                    actions: { confirm: { show: false }, cancel: { show: true, label: 'Ok' } },
                                });
                            this.keywordList();
                            this._changeDetectorRef.markForCheck();
                        } else {
                            this.keywordList();
                            this._changeDetectorRef.markForCheck();
                            this._utilService.onSuccess('Keyword has been release successfully!');
                        }
                    },
                    error: (err) => {
                        this._utilService.onError(err.error.message);
                        this._changeDetectorRef.markForCheck();
                    }
                });
            }
        });
    }

    sortData(event, type: 'asin' | 'keyword'): void {
        const currentEvent = type === 'asin' ? this.event : this.keywordEvent;
        this.loadData(
            type,
            currentEvent ? currentEvent.pageIndex + 1 : 1,
            currentEvent ? currentEvent.pageSize : getPageSize(this._paginator),
            event.active,
            event.direction
        );
    }

    pageChangeEvent(event, type: 'asin' | 'keyword'): void {
        if (type === 'asin') {
            this.event = event;
        } else {
            this.keywordEvent = event;
        }
        this.loadData(type, event.pageIndex + 1, event.pageSize, 'createdAt', 'desc');
    }

    loadData(type: 'asin' | 'keyword', pageIndex: number, pageSize: number, sortBy: string, sortOrder: any): void {
        if (type === 'asin') {
            this._bannedService.asinList(pageIndex, pageSize, sortBy, sortOrder, this.searchValue, this.filterQry)
                .subscribe((data) => {
                    this.asin_list = this._bannedService.asin$;
                });
        } else {
            this._bannedService.keywordList(pageIndex, pageSize, sortBy, sortOrder, this.searchValue, this.filterQry)
                .subscribe((data) => {
                    this.keyword_list = this._bannedService.keyword$;
                });
        }
    }
}
