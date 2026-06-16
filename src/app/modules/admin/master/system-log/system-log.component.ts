import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  TemplateRef,
  ViewChild,
} from "@angular/core";
import { FormGroup, FormControl } from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import { MatPaginator } from "@angular/material/paginator";
import { MatSort } from "@angular/material/sort";
import { LocalStorageService } from "app/core/local/local-storage.service";
import { Pagination } from "app/core/pagination/pagination.types";
import { systemLogModel } from "app/core/system-log/system-log.model";
import { SystemLogService } from "app/core/system-log/system-log.service";
import { UserService } from "app/core/user/user.service";
import { Constants } from "app/shared/constants";
import {
  Observable,
  Subject,
  debounceTime,
  map,
  merge,
  switchMap,
  takeUntil,
} from "rxjs";
import * as Excel from "exceljs/dist/exceljs.min";
import * as fs from "file-saver";
import { FuseUtilsService } from "@fuse/services/utils";
import { NavigationService } from "app/core/navigation/navigation.service";
import { finalize } from "rxjs/operators";

@Component({
  standalone: false,
  selector: "app-system-log",
  templateUrl: "./system-log.component.html",
  styleUrls: ["./system-log.component.scss"],
})
export class SystemLogComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild("viewDataTemplate") viewDataTemplate: TemplateRef<any>;
  @ViewChild(MatPaginator) private _paginator: MatPaginator;
  @ViewChild(MatSort) private _sort: MatSort;
  tooltip = Constants.systemLogDetails;
  isLoading: boolean = false;
  pagination: Pagination;
  systemLogFormInput: Observable<systemLogModel[]>;
  searchInputControl: FormControl = new FormControl();
  isSuperAdmin: boolean;
  permission: any;
  tmpQry: any = "";
  filterQry: any = {};
  searchValue: any = "";
  data: any;
  startDate: FormControl = new FormControl("");
  endDate: FormControl = new FormControl("");
  users: any;
  selectedOperation: any;
  selectedOperationBy: any;
  operationList: any;
  updateData: any;
  oldData: any;
  maxDate = new Date();
  isLoadingData: boolean = false;
  selectedRow: any;
  isResetDate: boolean = false;
  sellerInfo: any;
  private _unsubscribeAll: Subject<any> = new Subject<any>();
  constructor(
    private _changeDetectorRef: ChangeDetectorRef,
    private _systemLogService: SystemLogService,
    private _matDialog: MatDialog,
    private _userService: UserService,
    private _utilsService: FuseUtilsService,
    private _localService: LocalStorageService,
    private _navigationService: NavigationService,
  ) {
    this.sellerInfo = this._localService.getItem("user");
    this.isSuperAdmin = this.sellerInfo.isSuperAdmin;
  }

  ngOnInit(): void {
    if (!this.isSuperAdmin) {
      this.filterQry["operation_by"] = this.sellerInfo.id;
      // this.getSystemLogList();
    }
    this._navigationService.sellerRoleData$
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((data) => {
        this.permission = this._navigationService.getPermissionByRoute(
          data,
          "/master/system-logs",
        );
      });
    this._navigationService.userRoleData
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((data) => {
        if (!this.permission || !Object.keys(this.permission).length) {
          this.permission = this._navigationService.getPermissionByRoute(
            data,
            "/master/system-logs",
          );
        }
      });
    this.startDate.setValue(new Date());
    this.endDate.setValue(new Date());
    // Get the pagination
    this._systemLogService.pagination$
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((pagination: Pagination) => {
        // Update the pagination
        this.pagination = pagination;
        this._changeDetectorRef.markForCheck();
      });

    this.systemLogFormInput = this._systemLogService.systemLogs$;
    // Subscribe to search input field value changes
    this.searchInputControl.valueChanges
      .pipe(
        takeUntil(this._unsubscribeAll),
        debounceTime(300),
        switchMap((query) => {
          this.tmpQry = query ? query.trim() : "";
          this.isLoading = true;
          // this._paginator.pageIndex = 1;
          return this._systemLogService
            .getSystemLogList(
              1,
              this._paginator?.pageSize || 100,
              "createdAt",
              "desc",
              this.tmpQry,
              this.filterQry,
            )
            .pipe(
              finalize(() => {
                this.isLoading = false;
              }),
            );
        }),
      )
      .subscribe();

    this.getUsers();
    this.getOperationListInSystemLog();
  }

  ngAfterViewInit(): void {
    if (this._sort && this._paginator) {
      // Mark for check
      this._changeDetectorRef.markForCheck();

      this._sort.sortChange
        .pipe(takeUntil(this._unsubscribeAll))
        .subscribe(() => {
          // Reset back to the first page
          this._paginator.pageIndex = 0;
        });

      merge(this._sort.sortChange, this._paginator.page)
        .pipe(
          switchMap(() => {
            this.isLoading = true;
            return this._systemLogService
              .getSystemLogList(
                this._paginator.pageIndex + 1,
                this._paginator.pageSize,
                this._sort.active,
                this._sort.direction,
                this.tmpQry,
                this.filterQry,
              )
              .pipe(
                finalize(() => {
                  this.isLoading = false;
                }),
              );
          }),
        )
        .subscribe();
    }
  }

  getSystemLogList(): any {
    // this.tmpQry = this.searchInputControl.value || '';
    this.tmpQry = this.tmpQry ? this.tmpQry.trim() : "";
    return this._systemLogService
      .getSystemLogList(
        1,
        this._paginator?.pageSize || 100,
        "createdAt",
        "desc",
        this.tmpQry,
        this.filterQry,
      )
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe();
  }

  getUsers(): any {
    this._userService.sallerNameList().subscribe((response: any) => {
      if (response.status === 200) {
        this.users = response.data;
      }
    });
  }

  openDialog(id, key, operation): void {
    this.selectedRow = id;
    this.isLoadingData = false;

    const dialogRef = this._matDialog.open(this.viewDataTemplate);

    // Reset data when dialog closes
    dialogRef.afterClosed().subscribe(() => {
      setTimeout(() => {
        this.isLoadingData = false;
        this.selectedRow = "";
        this.data = null;
        this.oldData = null;
        this.updateData = null;
        this._changeDetectorRef.detectChanges();
      });
    });

    if (id) {
      setTimeout(() => {
        if (operation === "UPDATE" || operation === "BULK_UPDATE") {
          this._systemLogService
            .getSystemLogById(id, key, operation, 1)
            .subscribe((data: any) => {
              this.oldData = data.resultData[0].operation_data[0].oldData;
              this.data = data.resultData[0];
              this.isLoadingData = true;
              this._changeDetectorRef.detectChanges();
            });
          this._systemLogService
            .getSystemLogById(id, key, operation, 2)
            .subscribe((data: any) => {
              this.updateData =
                data.resultData[0].operation_data[0].updatedData;
              this._changeDetectorRef.detectChanges();
            });
        } else {
          this._systemLogService
            .getSystemLogById(id, key, operation, 3)
            .subscribe((data: any) => {
              this.isLoadingData = true;
              this.data = data.resultData[0];
              this._changeDetectorRef.detectChanges();
            });
        }
      });
    }
  }

  closeDialog(): void {
    this._matDialog.closeAll();
  }
  ngOnDestroy(): void {
    // Unsubscribe from all subscriptions
    this._unsubscribeAll.next(0);
    this._unsubscribeAll.complete();
  }

  isArray(value: any): boolean {
    return Array.isArray(value);
  }

  isObject(value: any): boolean {
    return typeof value === "object" && value !== null;
  }

  getNestedKeyValuePairs(obj: any): string {
    if (this.isObject(obj)) {
      return Object.entries(obj)
        .map(([key, value]) => {
          if (key !== "_id" && key !== "__v" && key !== "password") {
            return `${key}: ${this.isObject(value) ? `{ ${this.getNestedKeyValuePairs(value)} }` : value}`;
          }
          return null; // Exclude specified keys
        })
        .filter((entry) => entry !== null)
        .join(",");
    } else if (this.isArray(obj)) {
      return obj
        .map((item) =>
          this.isObject(item)
            ? `{ ${this.getNestedKeyValuePairs(item)} }`
            : item,
        )
        .join(", ");
    } else {
      return `${obj}`;
    }
  }

  getNestedKeyValuePairRole(obj: any): string {
    return Object.entries(obj)
      .map(([key, value]) => {
        if (key !== "_id" && key !== "__v" && key !== "password") {
          return `<div><span class="font-bold">${key}:</span> ${
            this.isObject(value)
              ? `{ ${this.getNestedKeyValuePairRole(value)} }`
              : value
          }</div>`;
        }
        return null; // Exclude specified keys
      })
      .filter((entry) => entry !== null)
      .join("");
  }

  onChangeFilter(value: number | boolean, filterType: string): any {
    // this.searchValue = '';

    if (value) {
      this.filterQry[filterType] = value;
    } else {
      delete this.filterQry[filterType];
    }

    this.getSystemLogList();
  }

  refresh(): void {
    const currentDate = new Date(); // Avoid multiple calls to new Date()

    Object.assign(this, {
      searchValue: "",
      selectedOperation: "",
      selectedOperationBy: "",
      tmpQry: "",
      filterQry: this.isSuperAdmin ? {} : { operation_by: this.sellerInfo.id },
    });

    this._paginator.pageIndex = 0;
    this.searchInputControl.reset(); // More appropriate for resetting form controls
    this.startDate.setValue(currentDate);
    this.endDate.setValue(currentDate);

    this.getSystemLogList();
  }

  clearDate(): void {
    this.startDate.setValue(new Date());
    this.endDate.setValue(new Date());
    this.filterQry["startDate"] = "";
    this.filterQry["endDate"] = "";
    this.isResetDate = false;
    this.getSystemLogList();
  }

  onDateClickFilter(): any {
    if (
      this.startDate.value &&
      this.startDate.value !== "" &&
      this.endDate.value &&
      this.endDate.value !== ""
    ) {
      // update date formate for search value
      const tmpStart = new Date(this.startDate.value);
      tmpStart.setDate(tmpStart.getDate());
      const tmpEnd = new Date(this.endDate.value);
      tmpEnd.setDate(tmpEnd.getDate() + 1);
      this.filterQry["startDate"] = new Date(tmpStart);
      this.filterQry["endDate"] = new Date(tmpEnd);
      this.isResetDate = true;
    }
    this.getSystemLogList();
  }

  getOperationListInSystemLog(): any {
    this._systemLogService
      .getOperationListInSystemLog()
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((data: any) => {
        this.operationList = data.data;
      });
  }

  formatDate(date): any {
    const year = date.getFullYear().toString().slice(-2);
    const month = ("0" + (date.getMonth() + 1)).slice(-2);
    const day = ("0" + date.getDate()).slice(-2);
    const hours = ("0" + date.getHours()).slice(-2);
    const minutes = ("0" + date.getMinutes()).slice(-2);
    const seconds = ("0" + date.getSeconds()).slice(-2);

    return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
  }

  exportexcel(): void {
    this.isLoading = true;
    const title = "Product Data Report";
    const workbook = new Excel.Workbook();
    const worksheet = workbook.addWorksheet();
    const header = [
      "Operation",
      "Performed By",
      "Operation Key",
      "Created Date",
    ];

    const headerRow = worksheet.addRow(header);
    let lastRow = worksheet.lastRow.number + 1;
    headerRow.height = 45;

    headerRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "C5E5FB" },
        width: "4.22 cm",
      };
      cell.border = {
        top: { style: "thin" },
        left: { style: "thin", innerWidth: 2 },
        bottom: { style: "thin" },
        right: { style: "thin" },
      };
      cell.font = {
        family: 2,
        bold: true,
      };
      cell.alignment = {
        vertical: "middle",
        horizontal: "center",
        wrapText: true,
      };
    });

    worksheet.columns[0].width = 15;
    worksheet.columns[1].width = 15;
    worksheet.columns[2].width = 30;
    worksheet.columns[3].width = 25;

    this._systemLogService
      .getSystemLogList(
        this._paginator.pageIndex,
        this.pagination.length,
        "createdAt",
        "desc",
        this.tmpQry,
        this.filterQry,
      )
      .subscribe(
        (response) => {
          const systemLogData = response.data;
          systemLogData.forEach((element) => {
            const row = [
              element.operation,
              `${element.first_name} ${element.last_name}`,
              element.key,
              this.formatDate(new Date(element.createdAt)),
            ];
            lastRow = worksheet.lastRow.number + 1;
            worksheet.addRow(row);
          });
          workbook.xlsx.writeBuffer().then((data) => {
            const blob = new Blob([data], {
              type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            });
            fs.saveAs(blob, "SystemLogData" + ".xlsx");
          });
          this.refresh();
        },
        ({ error }) => this._utilsService.onError(error.message),
      );
  }
}
