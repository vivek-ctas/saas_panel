/* eslint-disable @typescript-eslint/member-ordering */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { Location } from '@angular/common';
import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { fuseAnimations } from '@fuse/animations';
import { FuseUtilsService } from '@fuse/services/utils';
import { CreatePlan, Currency, Feature, Plan } from 'app/core/manage-plan/plan.model';
import { PlanService } from 'app/core/manage-plan/plan.service';
import _ from 'lodash';
import { Observable, Subject, takeUntil } from 'rxjs';


@Component({
	selector: 'app-manage-plan',
	templateUrl: './manage-plan.component.html',
	animations: fuseAnimations,
})
export class ManagePlanComponent implements OnInit, OnDestroy {
	btnDisable: boolean = false;
	planFormGroup: FormGroup = null;
	usageLimitFormGroup: FormGroup = this.fb.group({});
	isLoading: boolean = false;
	planId = '';
	selectedPlan: Plan | null = null;
	sections: any[];
	selectedSection = [];
	removedSelectedSetion = [];
	planFormInput: Observable<Plan[]>;
	featurList: Observable<Feature[]>;
	currencyList: Currency[] = [];
	usageLimitConcentCheckboxes: { [key: string]: boolean } = {}
	featureIds: { [key: string]: string[] } = {};
	sectionPermissions: Record<string, Record<'view' | 'delete' | 'update' | 'add', boolean>> = {};
	removeFeatureIds: { [key: string]: string[] } = {};
	removeSectionPermissions: Record<string, Record<'view' | 'delete' | 'update' | 'add', boolean>> = {};

	private _unsubscribeAll: Subject<any> = new Subject<void>();

	constructor(
		private _planService: PlanService,
		private _changeDetectorRef: ChangeDetectorRef,
		private _route: ActivatedRoute,
		private _location: Location,
		private _formBuilder: FormBuilder,
		private _router: Router,
		private _utilSevice: FuseUtilsService,
		private fb: FormBuilder
	) {
		this.featurList = this._planService.features$;
		this._planService.features$.subscribe()
	}

	ngOnInit(): void {

		this._planService.currencies$.subscribe((data: Currency[] | null) => {
			if (data) {
				this.currencyList = data
			}
		})
		// Create the selected role form
		this.planFormGroup = this._formBuilder.group({
			name: ['', [Validators.required]],
			currency: ['', [Validators.required]],
			interval: ['', [Validators.required]],
			price_cents: ['', [Validators.required, Validators.min(100)]],
			interval_count: ['', [Validators.required]],
			is_custom_plan: [true, [Validators.required]],
		});

		// Update Mode
		if (this._route.snapshot.paramMap.get('id')) {
			this.planId = this._route.snapshot.paramMap.get('id');
			this._planService
				.getSections()
				.pipe(takeUntil(this._unsubscribeAll))
				.subscribe(async (res) => {
					this.sections = res.data;
					this._planService
						.getPlanById(this.planId)
						.subscribe((data: any) => {
							if (data.status === 200) {
								if ('data' in data) {
									const typeD = data.data;
									_.get(typeD, "plan", null) && this.fillDataForEdit(typeD.plan)
									_.get(typeD, "permissions", null) && typeD.permissions.forEach(({ feature_id, limit, section_id }: {
										feature_id: string;
										section_id: string;
										limit: number;
										permission: string;
									}) => {
										this.toggleFeature(feature_id, true, section_id, limit);

									})
								}
								this._changeDetectorRef.markForCheck();
							}
						});
				});
		} else {
			this.getSections();
		}
	}

	ngOnDestroy(): void {
		// Unsubscribe from all subscriptions
		this._unsubscribeAll.next(0);
		this._unsubscribeAll.complete();
	}
	/**
	 * Reset form when plan type changes
	 */
	onPlanTypeChange() {
		// Clear all selected features and start fresh
		this.selectedSection = [];
		this.usageLimitConcentCheckboxes = {};
		this.usageLimitFormGroup = this.fb.group({});
	}
	// -----------------------------------------------------------------------------------------------------
	// @ Public methods
	// -----------------------------------------------------------------------------------------------------

	getSections(): any {
		// Get the section list
		return this._planService
			.getSections()
			.pipe(takeUntil(this._unsubscribeAll))
			.subscribe(async (res) => {
				this.sections = await res.data;
				this._changeDetectorRef.markForCheck();
			});
	}
	fillDataForEdit(data: Plan) {
		this.planFormGroup.patchValue({
			price_cents: _.get(data, "price_cents", ''),
			currency: `${_.get(data, "currency")}|${_.get(data, "currency_id")}`,
			interval: _.get(data, "interval", ''),
			interval_count: _.get(data, "interval_count", ''),
			name: _.get(data, "name", ''),
			is_custom_plan: _.get(data, "is_custom_plan", false)
		})
	}
	addPlan(): void {
		if (this.planFormGroup.invalid) {
			return;
		}

		const plan = this.planFormGroup.getRawValue();

		console.log('this.usageLimitFormGroup: ', this.usageLimitFormGroup);
		console.log('this.selectedSection: ', this.selectedSection);
		const permissonPayload = this.selectedSection.map(elem => {
			if (elem?.feature_id && this.usageLimitFormGroup.value[elem.feature_id]) {
				const limit = this.usageLimitFormGroup.value[elem.feature_id]
				return { ...elem, limit, has_limit: true }

			} else if (this.is_custom_plan && elem?.feature_id && !this.usageLimitFormGroup.value[elem.feature_id]) {
				return { ...elem, has_limit: false }
			}
		})
		// Trim all string values in formData
		Object.keys(plan).forEach((key) => {
			if (typeof plan[key] === 'string') {
				plan[key] = plan[key].trim();
			}
		});
		const { name,
			currency,
			interval,
			price_cents,
			interval_count,
			is_custom_plan } = plan
		const formData: CreatePlan = {
			permissions: permissonPayload, plan: {
				name,
				currency: currency ? currency.split('|')[0] : '',
				interval: interval,
				price_cents,
				interval_count: Number(interval_count),
				currency_id: currency ? currency.split('|')[1] : '',
				is_custom_plan
			}
		};
		if (!this.planId) {
			// add new plan
			this._planService.addPlan(formData).subscribe((data) => {
				if (data && data?.status === 200) {
					this._utilSevice.onSuccess(data.message);
					this._router.navigate(['master/manage-plan']);
				}
			}, ({ error }: { error: { [key: string]: any } }) => {
				this._utilSevice.onError(error.message);
			});
		} else {
			// update existing one plan
			this._planService.updatePlan(formData, this.planId).subscribe((data) => {
				if (data && data?.status === 200) {
					this._router.navigate(['master/manage-plan']);
				}
			}, ({ error }: { error: { [key: string]: any } }) => {
				this._utilSevice.onError(error.message);
			});
		}
	}

	goBack(): void {
		this._location.back();
	}

	trackByFn(index: number, item: any): any {
		return item._id || index;
	}

	@HostListener('keydown', ['$event'])
	onKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
		}
	}

	isFormValid(): boolean {
		return Object.keys(this.selectedSection).length > 0;
	}

	/**
	 * Enhanced toggle feature method to handle both regular and custom plans
	 */
	toggleFeature(featureId: string, checked: boolean, sectionId: string, limit: number = 3) {
		if (checked) {
			// Add feature to selected sections
			this.uniqueSectionAdd(featureId, sectionId);

			if (this.is_custom_plan) {
				// For custom plans, don't automatically add usage limit control
				// It will be added only when "Has usage limit?" checkbox is checked
				this.usageLimitConcentCheckboxes[featureId] = false;
			} else {
				// For regular plans, automatically add usage limit control
				this.usageLimitFormGroup.addControl(
					featureId,
					new FormControl(limit, [Validators.required, Validators.min(1)])
				);
			}
		} else {
			// Remove feature from selected sections
			this.uniqueSectionRemove(featureId, sectionId);

			// Remove usage limit control if it exists
			if (this.usageLimitFormGroup.contains(featureId)) {
				this.usageLimitFormGroup.removeControl(featureId);
			}

			// Remove from usage limit checkboxes tracking
			delete this.usageLimitConcentCheckboxes[featureId];
		}
	}

	/**
	 * Toggle usage limit for custom plans
	 */
	toggleUsageLimit(featureId: string, hasLimit: boolean) {
		this.usageLimitConcentCheckboxes[featureId] = hasLimit;

		if (hasLimit) {
			// Add usage limit form control with default value
			if (!this.usageLimitFormGroup.contains(featureId)) {
				this.usageLimitFormGroup.addControl(
					featureId,
					new FormControl(1, [Validators.required, Validators.min(1)])
				);
			}
		} else {
			// Remove usage limit form control (feature becomes unlimited)
			if (this.usageLimitFormGroup.contains(featureId)) {
				this.usageLimitFormGroup.removeControl(featureId);
			}
		}
	}

	/**
	 * Check if a feature has usage limit enabled (for custom plans)
	 */
	hasUsageLimit(featureId: string): boolean {
		return this.usageLimitConcentCheckboxes[featureId] === true;
	}

	/**
	 * Get if current plan is custom plan
	 */
	get is_custom_plan(): boolean {
		return this.planFormGroup.get('is_custom_plan')?.value as boolean;
	}

	/**
	 * Check if feature is enabled
	 */
	isFeatureEnabled(featureId: string): boolean {
		if (this.is_custom_plan) {
			// For custom plans, check if feature is in selectedSection
			return this.selectedSection.some(item => item.feature_id === featureId);
		} else {
			// For regular plans, check if usage limit control exists
			return this.usageLimitFormGroup.contains(featureId);
		}
	}

	/**
	 * Add feature to selected sections (avoid duplicates)
	 */
	uniqueSectionAdd(feature: string, section: string): void {
		if (!this.selectedSection.find(item => (item.feature_id === feature && item.section_id === section))) {
			this.selectedSection.push({ feature_id: feature, section_id: section });
		}
	}

	/**
	 * Remove feature from selected sections
	 */
	uniqueSectionRemove(feature: string, section: string): void {
		this.selectedSection = this.selectedSection.filter(item =>
			!(item.feature_id === feature && item.section_id === section)
		);
	}

	/**
	 * Get plan data for submission
	 */
	getPlanData() {
		const formData = this.planFormGroup.value;
		const features = [];

		// Process selected features based on plan type
		this.selectedSection.forEach(item => {
			const featureData: any = {
				feature_id: item.feature_id,
				section_id: item.section_id,
				enabled: true
			};

			if (this.is_custom_plan) {
				// For custom plans
				if (this.hasUsageLimit(item.feature_id)) {
					// Feature has usage limit
					featureData.has_limit = true;
					featureData.usage_limit = this.usageLimitFormGroup.get(item.feature_id)?.value || 0;
				} else {
					// Feature is unlimited
					featureData.has_limit = false;
					featureData.usage_limit = null; // or -1 for unlimited
				}
			} else {
				// For regular plans, all enabled features have limits
				featureData.has_limit = true;
				featureData.usage_limit = this.usageLimitFormGroup.get(item.feature_id)?.value || 0;
			}

			features.push(featureData);
		});

		return {
			...formData,
			features: features,
			is_custom_plan: this.is_custom_plan
		};
	}

	/**
	 * Load existing plan data (for edit mode)
	 */
	loadPlanData(planData: any) {
		// Populate form with existing data
		this.planFormGroup.patchValue(planData);

		// Clear existing selections
		this.selectedSection = [];
		this.usageLimitConcentCheckboxes = {};
		this.usageLimitFormGroup = this.fb.group({});

		// Load features
		if (planData.features && Array.isArray(planData.features)) {
			planData.features.forEach(feature => {
				// Add to selected sections
				this.uniqueSectionAdd(feature.feature_id, feature.section_id);

				if (planData.is_custom_plan) {
					// For custom plans
					if (feature.has_limit) {
						// Feature has usage limit
						this.usageLimitConcentCheckboxes[feature.feature_id] = true;
						this.usageLimitFormGroup.addControl(
							feature.feature_id,
							new FormControl(feature.usage_limit, [Validators.required, Validators.min(1)])
						);
					} else {
						// Feature is unlimited
						this.usageLimitConcentCheckboxes[feature.feature_id] = false;
					}
				} else {
					// For regular plans
					this.usageLimitFormGroup.addControl(
						feature.feature_id,
						new FormControl(feature.usage_limit, [Validators.required, Validators.min(1)])
					);
				}
			});
		}
	}


	/**
	 * Validate custom plan specific requirements
	 */
	validateCustomPlan(): boolean {
		if (!this.is_custom_plan) {
			return true; // No special validation for regular plans
		}

		// For custom plans, ensure that features with usage limit have valid values
		for (const featureId in this.usageLimitConcentCheckboxes) {
			if (this.usageLimitConcentCheckboxes[featureId]) {
				const control = this.usageLimitFormGroup.get(featureId);
				if (!control || control.invalid) {
					return false;
				}
			}
		}

		return true;
	}

	/**
	 * Enhanced form validation including custom plan rules
	 */
	isFormFullyValid(): boolean {
		return this.planFormGroup.valid &&
			this.isFormValid() &&
			this.validateCustomPlan() &&
			this.usageLimitFormGroup.valid;
	}



}
