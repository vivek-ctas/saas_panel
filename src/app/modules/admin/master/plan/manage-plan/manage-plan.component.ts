import { Location } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  HostListener,
  OnDestroy,
  OnInit,
} from "@angular/core";
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { fuseAnimations } from "@fuse/animations";
import { FuseUtilsService } from "@fuse/services/utils";
import {
  CreatePlan,
  Currency,
  Feature,
  Plan,
} from "app/core/manage-plan/plan.model";
import { PlanService } from "app/core/manage-plan/plan.service";
import _ from "lodash";
import {
  combineLatest,
  map,
  Observable,
  startWith,
  Subject,
  takeUntil,
} from "rxjs";

@Component({
  standalone: false,
  selector: "app-manage-plan",
  templateUrl: "./manage-plan.component.html",
  animations: fuseAnimations,
})
export class ManagePlanComponent implements OnInit, OnDestroy {
  btnDisable: boolean = false;
  planFormGroup: FormGroup = null;
  isLoading: boolean = false;
  planId = "";
  sections: any[];
  selectedSection = [];
  planFormInput: Observable<Plan[]>;
  featurList: Observable<Feature[]>;
  currencyList: Currency[] = [];
  featureIds: { [key: string]: string[] } = {};
  featureSearchCtrl: FormControl = new FormControl("");
  filteredFeatures$: Observable<Feature[]>;

  private _unsubscribeAll: Subject<any> = new Subject<void>();

  constructor(
    private _planService: PlanService,
    private _changeDetectorRef: ChangeDetectorRef,
    private _route: ActivatedRoute,
    private _location: Location,
    private _router: Router,
    private _utilSevice: FuseUtilsService,
    private fb: FormBuilder,
  ) {
    this.featurList = this._planService.features$;
    this._planService.features$.subscribe();
  }

  ngOnInit(): void {
    this.planFormGroup = this.fb.group({
      name: ["", [Validators.required, Validators.maxLength(20)]],
      desc: ["", [Validators.maxLength(300)]],
      price: [
        0,
        [
          Validators.required,
          Validators.min(1),
          Validators.pattern("^[0-9]{1,10}(\\.[0-9]{1,2})?$"), // Limits whole number up to 10 digits
        ],
      ],
      currency: ["inr", Validators.required],
      interval: ["month", Validators.required],
      trial_days: [14, [Validators.required, Validators.min(1)]],
      is_custom_plan: [false],
      is_popular: [false],
      discount: [0, [Validators.min(0), Validators.max(100)]],
      price_yearly: [{ value: 0, disabled: true }],
      quarterly_price: [{ value: 0, disabled: true }],
      marketing_features: this.fb.array([]),
      features: this.fb.array([]),
    });

    // Calculate prices when price, discount or interval changes
    this.planFormGroup
      .get("price")
      .valueChanges.pipe(takeUntil(this._unsubscribeAll))
      .subscribe(() => {
        this.calculatePrices();
      });

    this.planFormGroup
      .get("discount")
      .valueChanges.pipe(takeUntil(this._unsubscribeAll))
      .subscribe(() => {
        this.calculatePrices();
      });

    this.planFormGroup
      .get("interval")
      .valueChanges.pipe(takeUntil(this._unsubscribeAll))
      .subscribe(() => {
        this.calculatePrices();
      });

    this._planService.currencies$
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((currencies) => {
        if (currencies) {
          this.currencyList = currencies;
        }
      });
    // Setup searchable filtering logic
    this.filteredFeatures$ = combineLatest([
      this.featurList.pipe(startWith([])),
      this.featureSearchCtrl.valueChanges.pipe(startWith("")),
    ]).pipe(
      takeUntil(this._unsubscribeAll),
      map(([features, searchVal]) => {
        if (!features) return [];
        const searchStr = (searchVal || "").toLowerCase().trim();
        if (!searchStr) return features;
        return features.filter(
          (f) => f.name && f.name.toLowerCase().includes(searchStr),
        );
      }),
    );

    this._planService.currencies$
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((currencies) => {
        if (currencies) {
          this.currencyList = currencies;
        }
      });

    if (this._route.snapshot.paramMap.get("id")) {
      this.planId = this._route.snapshot.paramMap.get("id");

      this._planService.getPlanById(this.planId).subscribe((res: any) => {
        if (res.status === 200) {
          this.patchPlan(res.data);
        }
        this._changeDetectorRef.markForCheck();
      });
    }
  }
  get marketingFeatures(): FormArray {
    return this.planFormGroup.get("marketing_features") as FormArray;
  }

  get featureList(): FormArray {
    return this.planFormGroup.get("features") as FormArray;
  }

  addMarketingFeature(): void {
    this.marketingFeatures.push(this.fb.control("", Validators.required));
  }

  removeMarketingFeature(index: number): void {
    this.marketingFeatures.removeAt(index);
  }

  addFeatureRow(): void {
    this.featureList.push(
      this.fb.group({
        feature_id: ["", Validators.required],
        usage_count: [0, [Validators.required, Validators.min(0)]],
      }),
    );
  }

  removeFeatureRow(index: number): void {
    this.featureList.removeAt(index);
  }

  ngOnDestroy(): void {
    // Unsubscribe from all subscriptions
    this._unsubscribeAll.next(0);
    this._unsubscribeAll.complete();
  }

  // -----------------------------------------------------------------------------------------------------
  // @ Public methods
  // -----------------------------------------------------------------------------------------------------

  fillDataForEdit(data: Plan) {
    this.planFormGroup.patchValue({
      price_cents: _.get(data, "price_cents", ""),
      currency: `${_.get(data, "currency")}|${_.get(data, "currency_id")}`,
      interval: _.get(data, "interval", ""),
      interval_count: _.get(data, "interval_count", ""),
      name: _.get(data, "name", ""),
      is_custom_plan: _.get(data, "is_custom_plan", false),
      is_popular: _.get(data, "is_popular", false),
    });

    // Load shop data from database with proper plan ID
    console.log("Loading shop data for plan:", this.planId);
  }
  addPlan(): void {
    if (this.planFormGroup.invalid) {
      this.planFormGroup.markAllAsTouched();
      return;
    }

    const payload: CreatePlan = this.planFormGroup.getRawValue();

    if (!this.planId) {
      this._planService.addPlan(payload).subscribe({
        next: (res: any) => {
          this._utilSevice.onSuccess(res.message);

          this._router.navigate(["master/manage-plan"]);
          this._changeDetectorRef.markForCheck();
        },

        error: (err) => {
          this._utilSevice.onError(
            err?.error?.message || "Something went wrong",
          );
        },
      });
    } else {
      this._planService.updatePlan(payload, this.planId).subscribe({
        next: (res: any) => {
          this._utilSevice.onSuccess(res.message);

          this._router.navigate(["master/manage-plan"]);
          this._changeDetectorRef.markForCheck();
        },

        error: (err) => {
          this._utilSevice.onError(
            err?.error?.message || "Something went wrong",
          );
        },
      });
    }
  }

  goBack(): void {
    this._location.back();
  }
  patchPlan(plan: any): void {
    this.planFormGroup.patchValue({
      name: plan.name,
      desc: plan.desc,
      price: plan.price,
      currency: plan.currency,
      interval: plan.interval,
      trial_days: plan.trial_days,
      is_custom_plan: plan.is_custom_plan,
      is_popular: plan.is_popular,
      discount: plan.discount || 0,
      price_yearly: plan.price_yearly || 0,
      quarterly_price: plan.quarterly_price || 0,
    });
    this.calculatePrices();

    if (plan.marketing_features?.length) {
      plan.marketing_features.forEach((feature: string) => {
        this.marketingFeatures.push(this.fb.control(feature));
      });
    }

    if (plan.features?.length) {
      plan.features.forEach((item: any) => {
        this.featureList.push(
          this.fb.group({
            feature_id: item.feature_id,
            usage_count: item.usage_count,
          }),
        );
      });
    }
  }

  trackByFn(index: number, item: any): any {
    return item._id || index;
  }

  @HostListener("keydown", ["$event"])
  onKeydown(event: KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
    }
  }

  isFormValid(): boolean {
    return Object.keys(this.selectedSection).length > 0;
  }

  /**
   * Get if current plan is custom plan
   */
  get is_custom_plan(): boolean {
    return this.planFormGroup.get("is_custom_plan")?.value as boolean;
  }
  get is_popular(): boolean {
    return this.planFormGroup.get("is_popular")?.value as boolean;
  }

  calculatePrices(): void {
    const price = this.planFormGroup.get("price").value || 0;
    const discount = this.planFormGroup.get("discount").value || 0;
    const interval = this.planFormGroup.get("interval").value;

    // Quarterly calculation
    if (interval === "quarterly" || interval === "both") {
      const quarterlyBasePrice = price * 3;
      const quarterlyPrice =
        quarterlyBasePrice - (quarterlyBasePrice * discount) / 100;
      this.planFormGroup
        .get("quarterly_price")
        .setValue(quarterlyPrice, { emitEvent: false });
    } else {
      this.planFormGroup
        .get("quarterly_price")
        .setValue(0, { emitEvent: false });
    }

    // Backward compatibility for Yearly (if still needed)
    if (interval === "year") {
      const yearlyBasePrice = price * 12;
      const priceYearly = yearlyBasePrice - (yearlyBasePrice * discount) / 100;
      this.planFormGroup
        .get("price_yearly")
        .setValue(priceYearly, { emitEvent: false });
    } else {
      this.planFormGroup.get("price_yearly").setValue(0, { emitEvent: false });
    }
  }
}
