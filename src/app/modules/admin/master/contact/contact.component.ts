import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  TemplateRef,
  ViewChild,
} from "@angular/core";
import { FormBuilder, FormControl, FormGroup } from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import { MatPaginator } from "@angular/material/paginator";
import { MatSort } from "@angular/material/sort";
import { Router } from "@angular/router";
import { FuseAlertService } from "@fuse/components/alert";
import { AlertService } from "app/core/alert/alert.service";
import { Contact, ContactFilter } from "app/core/manage-contact/contact.model";
import { ContactService } from "app/core/manage-contact/contact.service";
import { NavigationService } from "app/core/navigation/navigation.service";
import { Constants } from "app/shared/constants";
import { getPageSize } from "app/shared/pagination.util";
import {
  Observable,
  Subject,
  debounceTime,
  map,
  merge,
  switchMap,
  takeUntil,
} from "rxjs";

@Component({
  standalone: false,
  selector: "app-contact",
  templateUrl: "./contact.component.html",
  styleUrls: ["./contact.component.scss"],
})
export class ContactListComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild(MatPaginator) private _paginator: MatPaginator;
  @ViewChild(MatSort) private _sort: MatSort;
  @ViewChild("messagePopup") messagePopup: TemplateRef<any>;

  isLoading: boolean = false;
  pagination: any;
  searchInputControl: FormControl = new FormControl();
  contactFormInput: Observable<Contact[]>;
  contacts: Contact[] = [];
  isSuperAdmin: boolean = false;
  permissionGuard: any = {};
  tmpQry: string = "";
  filterQry: ContactFilter = {};
  contactSearchFormGroup: FormGroup;
  selectedContact: Contact | null = null;
  pageLimit: number = Constants.pageLimit;
  pageOptions: number[] = Constants.pageOptions;
  tooltip = "Contact Inquiries";

  readonly statusMap: Record<number, { label: string; class: string }> = {
    0: { label: "New", class: "bg-blue-100 text-blue-800" },
    1: { label: "Read", class: "bg-yellow-100 text-yellow-800" },
    2: { label: "Replied", class: "bg-green-100 text-green-800" },
  };

  readonly inquiryTypeMap: Record<string, { label: string; class: string }> = {
    sales: { label: "Sales", class: "bg-purple-100 text-purple-800" },
    support: { label: "Support", class: "bg-red-100 text-red-800" },
    partnership: {
      label: "Partnership",
      class: "bg-indigo-100 text-indigo-800",
    },
    general: { label: "General", class: "bg-gray-100 text-gray-700" },
  };

  private _unsubscribeAll: Subject<any> = new Subject<any>();

  constructor(
    private _changeDetectorRef: ChangeDetectorRef,
    private _contactService: ContactService,
    private _router: Router,
    private _fuseAlertService: FuseAlertService,
    private _formBuilder: FormBuilder,
    private _alertService: AlertService,
    private _navigationService: NavigationService,
    private _matDialog: MatDialog,
  ) {
    if (
      this._navigationService.isSuperAdmin ||
      this._navigationService.isPremisesUser
    ) {
      this.isSuperAdmin = this._navigationService.isSuperAdmin;
    } else {
      this._router.navigate(["/404-not-found"]);
    }
  }

  ngOnInit(): void {
    this._navigationService.userRoleData
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((data) => {
        if (data && data?.permissions && Array.isArray(data?.permissions)) {
          this.permissionGuard =
            data?.permissions.find(
              (item: any) => item?.section_name === "Contact",
            ) || {};
        }
      });

    // Subscribe to contacts observable
    this._contactService.contacts$
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((contacts: Contact[]) => {
        this.contacts = contacts || [];
      });

    // Subscribe to pagination
    this._contactService.pagination$
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((pagination) => {
        this.pagination = pagination;
        this._changeDetectorRef.markForCheck();
      });

    this.contactFormInput = this._contactService.contacts$;

    // Build search/filter form
    this.contactSearchFormGroup = this._formBuilder.group({
      status: [""],
      inquiry_type: [""],
    });

    // Search input — debounced
    this.searchInputControl.valueChanges
      .pipe(
        takeUntil(this._unsubscribeAll),
        debounceTime(300),
        switchMap((query) => {
          this.tmpQry = (query || "").trim();
          this.isLoading = true;
          return this._contactService.getContacts(
            1,
            getPageSize(this._paginator),
            "createdAt",
            "desc",
            this.tmpQry,
            this.filterQry,
          );
        }),
        map(() => {
          this.isLoading = false;
        }),
      )
      .subscribe();

    // Filter form — debounced
    this.contactSearchFormGroup.valueChanges
      .pipe(
        takeUntil(this._unsubscribeAll),
        debounceTime(300),
        switchMap((query) => {
          this.filterQry = query;
          this.isLoading = true;
          return this._contactService.getContacts(
            1,
            getPageSize(this._paginator),
            "createdAt",
            "desc",
            this.tmpQry,
            this.filterQry,
          );
        }),
        map(() => {
          this.isLoading = false;
        }),
      )
      .subscribe();
  }

  ngAfterViewInit(): void {
    if (this._sort && this._paginator) {
      this._changeDetectorRef.markForCheck();

      this._sort.sortChange
        .pipe(takeUntil(this._unsubscribeAll))
        .subscribe(() => {
          this._paginator.pageIndex = 0;
        });

      merge(this._sort.sortChange, this._paginator.page)
        .pipe(
          switchMap(() => {
            this.isLoading = true;
            return this._contactService.getContacts(
              this._paginator.pageIndex + 1,
              this._paginator.pageSize,
              this._sort.active,
              this._sort.direction,
              this.tmpQry,
              this.filterQry,
            );
          }),
          map(() => {
            this.isLoading = false;
          }),
        )
        .subscribe();
    }
  }

  ngOnDestroy(): void {
    this._unsubscribeAll.next(0);
    this._unsubscribeAll.complete();
  }

  // ─── Public helpers ────────────────────────────────────────────────────────

  refresh(): void {
    this.searchInputControl.setValue("");
    this.contactSearchFormGroup.get("status").setValue("");
    this.contactSearchFormGroup.get("inquiry_type").setValue("");
  }

  getContacts(): void {
    this.tmpQry = this.searchInputControl.value || "";
    this.filterQry = this.contactSearchFormGroup.value || {};
    this._contactService
      .getContacts(
        1,
        getPageSize(this._paginator),
        "createdAt",
        "desc",
        this.tmpQry,
        this.filterQry,
      )
      .pipe(
        takeUntil(this._unsubscribeAll),
        map(() => {
          this.contactFormInput = this._contactService.contacts$;
        }),
      )
      .subscribe();
  }

  openMessage(contact: Contact): void {
    this.selectedContact = contact;

    // Auto-mark as "read" if still "new"
    if (contact.status === 0) {
      this._contactService.updateContactStatus(contact._id, 1).subscribe(() => {
        contact.status = 1;
        this._changeDetectorRef.markForCheck();
      });
    }

    this._matDialog.open(this.messagePopup, {
      width: "600px",
      maxWidth: "95vw",
      panelClass: "contact-message-dialog",
    });
  }

  closeDialog(): void {
    this._matDialog.closeAll();
    this.selectedContact = null;
  }

  replyToContact(contact: Contact): void {
    if (!contact?.email) {
      return;
    }

    const subject = `Re: Inquiry from ${contact.first_name} ${contact.last_name}`;
    const body = `\n\n---\nOriginal message:\n${contact.message}`;
    // const mailtoUrl = `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const gmailUrl =
      `https://mail.google.com/mail/?view=cm&fs=1` +
      `&to=${encodeURIComponent(contact.email)}` +
      `&su=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(body)}`;
    //
    window.open(gmailUrl, "_blank");
    // window.location.href = mailtoUrl;
    if (contact.status !== 2) {
      this.updateStatus(contact, 2, false);
    }
  }

  updateStatus(
    contact: Contact,
    status: number,
    showAlert: boolean = true,
  ): void {
    this._contactService.updateContactStatus(contact._id, status).subscribe(
      () => {
        contact.status = status as any;
        if (showAlert) {
          this._alertService.message = "Contact status updated successfully!";
          this._fuseAlertService.show("alert_success");
          setTimeout(
            () => this._fuseAlertService.dismiss("alert_success"),
            2500,
          );
        }
        this._changeDetectorRef.markForCheck();
      },
      ({ error }) => {
        this._alertService.message =
          error?.message || "Failed to update status.";
        this._fuseAlertService.show("alert_error");
        setTimeout(() => this._fuseAlertService.dismiss("alert_error"), 2500);
        this._changeDetectorRef.markForCheck();
      },
    );
  }

  // ─── Permission guards (mirrors plan component) ─────────────────────────────

  get canUpdate(): boolean {
    if (this._navigationService.isSuperAdmin) return true;
    if (this.permissionGuard && "update" in this.permissionGuard) {
      return Boolean(this.permissionGuard["update"]);
    }
    return true;
  }
}
