/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { AfterViewInit, ChangeDetectorRef, Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { Router } from '@angular/router';
import { FuseAlertService } from '@fuse/components/alert';
import { FuseConfirmationService } from '@fuse/services/confirmation';
import { AlertService } from 'app/core/alert/alert.service';
import { Plan } from 'app/core/manage-plan/plan.model';
import { PlanService } from 'app/core/manage-plan/plan.service';
import { Role } from 'app/core/manage-role/role.model';
import { RoleService } from 'app/core/manage-role/role.service';
import { NavigationService } from 'app/core/navigation/navigation.service';
import { Pagination } from 'app/core/pagination/pagination.types';
import { Constants } from 'app/shared/constants';
import { Observable, Subject, debounceTime, map, merge, switchMap, takeUntil } from 'rxjs';

@Component({
  selector: 'app-plan',
  templateUrl: './plan.component.html',
  styleUrls: ['./plan.component.scss']
})
export class PlanListComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild(MatPaginator) private _paginator: MatPaginator;
  @ViewChild(MatSort) private _sort: MatSort;
  @ViewChild('featurePopup')
  featurePopup: TemplateRef<any>;
  btnDisable: boolean = false;

  tooltip = 'Constants.roleDetails';
  isLoading: boolean = false;
  pagination: Pagination;
  searchInputControl: FormControl = new FormControl();
  planFormInput: Observable<Plan[]>;
  isSuperAdmin: boolean;
  permission: any;
  tmpQry: any = '';
  filterQry: any = {};
  searchValue: any = '';
  planSearchFromGroup: FormGroup;
  removePlanConfirm: FormGroup;
  togglePlanStatusConfirm: FormGroup;
  pageLimit: number = Constants.pageLimit;
  pageOptions: number[] = Constants.pageOptions;
  private _unsubscribeAll: Subject<any> = new Subject<any>();
  premisesUser: boolean = false;
  popupFeatureList: any = [];
  permissionGuard: any = {};

  constructor(
    private _changeDetectorRef: ChangeDetectorRef,
    private _planService: PlanService,
    private _router: Router,
    private _fuseAlertService: FuseAlertService,
    private _confirmationService: FuseConfirmationService,
    private _formBuilder: FormBuilder,
    private _alertService: AlertService,
    private _navigationService: NavigationService,
    private _matDialog: MatDialog,
  ) {
    if (this._navigationService.isSuperAdmin || this._navigationService.isPremisesUser) {
      this.isSuperAdmin = this._navigationService.isSuperAdmin;
      this.premisesUser = this._navigationService.isPremisesUser;
      this;
    } else {
      this._router.navigate(['/404-not-found']);
    }
  }

  ngOnInit(): void {
    this._navigationService.userRoleData.subscribe((data) => {
      if (data && data?.permissions && Array.isArray(data?.permissions) && data?.permissions.find((item: any) => item?.section_name === 'Role')) {
        this.permissionGuard = data?.permissions.find(item => item?.section_name === 'Plan');
      }
    });
    this.removePlanConfirm = this._formBuilder.group({
      title: 'Remove Plan',
      message:
        'Are you sure you want to remove Plan permission permanently?',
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

    this.planSearchFromGroup = this._formBuilder.group({
      status: [''],
    });

    this.togglePlanStatusConfirm = this._formBuilder.group({
      title: 'Change Plan Status',
      message: 'Are you sure you want to change status of Plan?',
      icon: this._formBuilder.group({
        show: true,
        name: 'heroicons_outline:exclamation',
        color: 'warn',
      }),
      actions: this._formBuilder.group({
        confirm: this._formBuilder.group({
          show: true,
          label: 'Change Status',
          color: 'warn',
        }),
        cancel: this._formBuilder.group({
          show: true,
          label: 'Cancel',
        }),
      }),
      dismissible: true,
    });


    // Get the pagination
    this._planService.pagination$
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((pagination: Pagination) => {
        // Update the pagination
        this.pagination = pagination;
        this._changeDetectorRef.markForCheck();
      });

    // Get the roles
    this.planFormInput = this._planService.plans$;

    // Subscribe to search input field value changes
    this.searchInputControl.valueChanges
      .pipe(
        takeUntil(this._unsubscribeAll),
        debounceTime(300),
        switchMap((query) => {
          this.tmpQry = query.trim();
          this.isLoading = true;
          return this._planService.getPlans(
            1,
            this.pageLimit,
            'createdAt',
            'desc',
            this.tmpQry,
            this.filterQry
          );
        }),
        map(() => {
          this.isLoading = false;
        })
      )
      .subscribe();

    this.planSearchFromGroup.valueChanges
      .pipe(
        takeUntil(this._unsubscribeAll),
        debounceTime(300),
        switchMap((query) => {
          this.filterQry = query;
          this.isLoading = true;
          return this._planService.getPlans(
            1,
            this.pageLimit,
            'createdAt',
            'desc',
            this.tmpQry,
            this.filterQry
          );
        }),
        map(() => {
          this.isLoading = false;
        })
      )
      .subscribe();
  }

  getPlanes(): any {
    this.tmpQry = this.searchInputControl.value || '';
    this.filterQry = this.planSearchFromGroup.value || {};
    return this._planService
      .getPlans(1, this.pageLimit, 'createdAt', 'desc', this.tmpQry, this.filterQry)
      .pipe(
        takeUntil(this._unsubscribeAll),
        map(() => {
          this.planFormInput = this._planService.plans$;
        })
      )
      .subscribe();
  }

  ngAfterViewInit(): void {
    if (this._sort && this._paginator) {
      // Mark for check
      this._changeDetectorRef.markForCheck();

      // If the user changes the sort order...
      this._sort.sortChange
        .pipe(takeUntil(this._unsubscribeAll))
        .subscribe(() => {
          // Reset back to the first page
          this._paginator.pageIndex = 0;
        });

      // Get role if sort or page changes
      merge(this._sort.sortChange, this._paginator.page)
        .pipe(
          switchMap(() => {
            this.isLoading = true;
            return this._planService.getPlans(
              this._paginator.pageIndex + 1,
              this._paginator.pageSize,
              this._sort.active,
              this._sort.direction,
              this.tmpQry,
              this.filterQry
            );
          }),
          map(() => {
            this.isLoading = false;
          })
        )
        .subscribe();
    }
  }

  ngOnDestroy(): void {
    // Unsubscribe from all subscriptions
    this._unsubscribeAll.next(0);
    this._unsubscribeAll.complete();
  }

  // -----------------------------------------------------------------------------------------------------
  // @ Public methods
  // -----------------------------------------------------------------------------------------------------
  closeDialog(): void {
    this._matDialog.closeAll();
    this.popupFeatureList = [];
  }

  CategoryDialogOpen(featureList: any[]): void {
    this._matDialog.open(this.featurePopup);
    this.popupFeatureList =
      (featureList &&
        Array.isArray(featureList) &&
        featureList.map((e) => {
          return { feature_name: e?.feature_name || null, limit: e?.limit || null };
        })) ||
      [];
  }
  addPlan(): void {
    this._router.navigate(['master/manage-plan/add']);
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

  deleteSelectedPlan(id: string): void {
    const dialogRef = this._confirmationService.open(
      this.removePlanConfirm.value
    );
    // Subscribe to afterClosed from the dialog reference
    dialogRef.afterClosed().subscribe((result) => {
      if (result === 'confirmed') {
        // Delete the role from the DB
        this._planService
          .deletePlan(id)
          .subscribe(() => {
            this.getPlanes();
            this._alertService.message =
              'Plan has been deleted successfully!';
            this._fuseAlertService.show('alert_success');
            setTimeout(() => {
              this._fuseAlertService.dismiss('alert_success');
            }, 2500);
            this._changeDetectorRef.markForCheck();
          }, ({ error }) => {
            this._alertService.message = error.message;
            this._fuseAlertService.show('alert_error');
            setTimeout(() => {
              this._fuseAlertService.dismiss('alert_error');
            }, 2500);
            this._changeDetectorRef.markForCheck();
          });
        this._changeDetectorRef.markForCheck();
      }
    });
  }

  togglePlanStatus(id: string, event: Record<string, any>): void {
    const dialogRef = this._confirmationService.open(
      this.togglePlanStatusConfirm.value
    );
    // Subscribe to afterClosed from the dialog reference
    dialogRef.afterClosed().subscribe((result) => {
      if (result === 'confirmed') {
        this._planService
          .updatePlanStatus(
            id,
            { status: event.checked ? 1 : 0 }
          ).subscribe(() => {
            this.getPlanes();
            this._alertService.message = (
              'Plan status has been changed successfully!');
            this._fuseAlertService.show('alert_success');
            setTimeout(() => {
              this._fuseAlertService.dismiss('alert_success');
            }, 2500);
            this._changeDetectorRef.markForCheck();
          }, ({ error }) => {
            this._alertService.message = error.message;
            this._fuseAlertService.show('alert_error');
            setTimeout(() => {
              this._fuseAlertService.dismiss('alert_error');
            }, 2500);
            event.source.checked = !event.source.checked;
            this._changeDetectorRef.markForCheck();
          });
      } else {
        event.source.checked = !event.source.checked;
        this._changeDetectorRef.markForCheck();
      }
    });
  }

  trackByFn(index: number, item: any): any {
    return item._id || index;
  }

  refresh() {
    this.searchInputControl.setValue('');
    this.planSearchFromGroup.get('status').setValue(3);
  }

}
