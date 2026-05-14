/* eslint-disable @typescript-eslint/member-ordering */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { OverlayRef } from '@angular/cdk/overlay';
import { MatDrawerToggleResult } from '@angular/material/sidenav';
import { Subject, Subscription } from 'rxjs';
import { FuseUtilsService } from '@fuse/services/utils';
import { environment } from 'environments/environment';
import { Constants } from 'app/shared/constants';
import { TagListComponent } from '../list/list.component';
import { TagService } from 'app/core/tag-setting/tag-setting.service';

@Component({
    standalone: false,
    selector: 'marketplace-details',
    templateUrl: './details.component.html',
    styleUrls: ['./details.component.scss'],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TagDetailsComponent implements OnInit, OnDestroy {
    editMode: boolean = false;
    tags: any[];
    tagsEditMode: boolean = false;
    contact: any;
    pageLimit: number = Constants.pageLimit;
    tagId: string;
    selectedFileForUpload: any;
    importFileConfirm: FormGroup;
    btnDisable: boolean;
    isLoading: boolean;
    selectedFileName: any;
    data: { original_file_name: any; file_name: any; file_headers: string[] };
    selectedMarketplaceData: any;
    validExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'];
    tagFormGroup: FormGroup;
    btnDisabled = false;
    bannerImage = '';
    sequences: number[] = Array.from({ length: 15 }, (_, i) => i + 1);
    imagePath: string = environment.uploadPath + 'banners/';
    imageUrl: string = '';
    fileToUpload: File = null;
    bannerSize: { type: string; size: string };
    file: any;
    private _tagsPanelOverlayRef: OverlayRef;
    private _unsubscribeAll: Subject<any> = new Subject<any>();
    private routeSubscription: Subscription;


    /**
     * Constructor
     */
    constructor(
        private _activatedRoute: ActivatedRoute,
        private _tagListComponent: TagListComponent,
        private _tagService: TagService,
        private _utilService: FuseUtilsService,
        private _changeDetectorRef: ChangeDetectorRef,
        private _router: Router,
    ) {
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        // Open the drawer when the component is initialized
        this._tagListComponent.matDrawer.open();

        // Subscribe to the route parameters to get the tagId
        this.routeSubscription = this._activatedRoute.paramMap.subscribe((params) => {
            this.tagId = params.get('id');

            // Check if the tagId is 'add' to reset the form
            if (this.tagId === 'add') {
                this.tagFormGroup?.reset(); // Reset the form for 'add' mode
            } else {
                this.initializeForm(); // Initialize the form with data for 'edit' mode
            }
        });

        // Initialize the form group with the necessary fields
        this.tagFormGroup = new FormGroup({
            tag: new FormControl('', [Validators.required, Validators.minLength(3), Validators.maxLength(70)]),
            description: new FormControl('', [Validators.required, Validators.minLength(10), Validators.maxLength(255)]),
        });
    }

    initializeForm(): void {
        if (this.tagId && this.tagId !== 'add') {
            this._tagService.getTagById(this.tagId).subscribe((res: any) => {
                this.tagFormGroup.patchValue(res.data);
            });
        }
    }

    /**
     * On destroy
     */
    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this._unsubscribeAll.next(null);
        this._unsubscribeAll.complete();
        this.routeSubscription.unsubscribe();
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
        return this._tagListComponent.matDrawer.close();
    }


    getTag(): void {
        this._tagService
            .getAllTagList(1, this.pageLimit, 'createdAt', 'desc', '', {})
            .subscribe((data: any) => {
                this._changeDetectorRef.markForCheck();
            });
    }

    addUpdatePortal(): void {
        if (!this.tagFormGroup.valid) {
            return;
        }
        // const formData = new FormData();
        // formData.append('image_url', this.tagFormGroup.get('image_url')?.value || '');
        // formData.append('portal_name', this.tagFormGroup.get('portal_name')?.value || '');
        // formData.append('portal_number', this.tagFormGroup.get('portal_number')?.value || '');
        this.btnDisabled = true;
        if (this.tagId !== '' && this.tagId !== 'add') {
            this._tagService
                .updateTag(this.tagId, this.tagFormGroup.value)

                .subscribe(
                    (newData: any) => {
                        this._utilService.onSuccess(
                            'portal has been updated successfully.');
                        this.closeDrawer();
                        this.getTag();
                        this._router.navigate(['../'], { relativeTo: this._activatedRoute, });
                        this._changeDetectorRef.markForCheck();
                        this.btnDisabled = true;
                    },
                    (error) => {
                        this._utilService.onError(error.error.message);
                        this.btnDisabled = false;
                    }
                );
        } else {
            this._tagService.addTag(this.tagFormGroup.value).subscribe(
                () => {
                    this._utilService.onSuccess(
                        'portal has been added successfully.');
                    this.closeDrawer();
                    this.getTag();
                    this._router.navigate(['../'], { relativeTo: this._activatedRoute, });
                    this._changeDetectorRef.markForCheck();
                    this.btnDisabled = true;
                },
                (error) => {
                    this._utilService.onError(error.error.message);
                    this.btnDisabled = false;
                }
            );
        }
    }

    stopScrollingWheel(e): any {
        return e.target.blur();
    }

    onPortalNumberInput(event: any): void {
        const input = event.target as HTMLInputElement;
        if (input.value.length > 10) {
            input.value = input.value.slice(0, 10);
            this.tagFormGroup.get('portal_number')?.setValue(input.value);
        }
    }

    @HostListener('keydown', ['$event'])
    onKeydown(event: KeyboardEvent) {
        if (event.key === 'Enter') {
            event.preventDefault(); // Prevent the default form submission behavior
            this.addUpdatePortal();
        }
    }
}
