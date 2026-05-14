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
import { PortalService } from 'app/core/portal/portal.service';
import { PlanShopService } from 'app/core/plan-shop/plan-shop.service';
import _ from 'lodash';
import { Observable, Subject, takeUntil } from 'rxjs';


@Component({
    standalone: false,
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
	
	// Shop-related properties
	shopList: any[] = [];
	selectedShops: string[] = [];
	shopDynamicFields: { [shopId: string]: any[] } = {};
	
	// Custom field selections
	selectedCustomFields: { [shopId: string]: string[] } = {};

	private _unsubscribeAll: Subject<any> = new Subject<void>();

	constructor(
		private _planService: PlanService,
		private _changeDetectorRef: ChangeDetectorRef,
		private _route: ActivatedRoute,
		private _location: Location,
		private _formBuilder: FormBuilder,
		private _router: Router,
		private _utilSevice: FuseUtilsService,
		private fb: FormBuilder,
		private _portalService: PortalService,
		private _planShopService: PlanShopService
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
		
		// Load shops for selection
		this.loadShops();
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
		
		// Load shop data from database with proper plan ID
		console.log('Loading shop data for plan:', this.planId);
		this.loadShopDataForPlan();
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
			permissions: permissonPayload, 
			plan: {
				name,
				currency: currency ? currency.split('|')[0] : '',
				interval: interval,
				price_cents,
				interval_count: Number(interval_count),
				currency_id: currency ? currency.split('|')[1] : '',
				is_custom_plan
			}
		};
		
		// Prepare shop data separately
		const shopData = {
			selectedShops: this.selectedShops,
			shopDynamicFields: this.shopDynamicFields,
			selectedCustomFields: this.selectedCustomFields
		};
		if (!this.planId) {
			// add new plan
			this._planService.addPlan(formData).subscribe((data) => {
				if (data && data?.status === 200) {
					// Save shop data after plan is created successfully
					const planResponse = data.data as any;
					console.log('Plan created successfully:', planResponse);
					console.log('Plan ID to use for shop data:', planResponse._id);
					console.log('Shop data to save:', shopData);
					
					if (planResponse && planResponse._id) {
						const shopDataToSave = {
							planId: planResponse._id,
							...shopData
						};
						console.log('Final shop data payload:', shopDataToSave);
						
						this._planShopService.savePlanShopData(shopDataToSave).subscribe({
							next: (shopResponse) => {
								console.log('✅ Shop data saved successfully:', shopResponse);
							},
							error: (shopError) => {
								console.error('❌ Error saving shop data:', shopError);
								// Fallback to localStorage
								console.log('🔄 Falling back to localStorage...');
								localStorage.setItem(`plan_shop_data_${planResponse._id}`, JSON.stringify(shopDataToSave));
							}
						});
					} else {
						console.error('❌ No plan ID available for saving shop data');
					}
					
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
					// Save shop data after plan update
					console.log('Plan updated successfully, saving shop data...');
					console.log('Plan ID for shop data:', this.planId);
					console.log('Shop data to save:', shopData);
					
					const shopDataToSave = {
						planId: this.planId,
						...shopData
					};
					console.log('Final shop data payload for update:', shopDataToSave);
					
					this._planShopService.savePlanShopData(shopDataToSave).subscribe({
						next: (shopResponse) => {
							console.log('✅ Shop data saved successfully after update:', shopResponse);
						},
						error: (shopError) => {
							console.error('❌ Error saving shop data after update:', shopError);
							// Fallback to localStorage
							console.log('🔄 Falling back to localStorage...');
							localStorage.setItem(`plan_shop_data_${this.planId}`, JSON.stringify(shopDataToSave));
						}
					});
					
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

	/**
	 * Load all shops for selection
	 */
	loadShops(): void {
		console.log('🔄 Loading shops...');
		this._portalService.portalNameList().subscribe((data) => {
			console.log('📦 Portal service response:', data);
			if (data && data?.status === 200 && data?.data) {
				this.shopList = data.data;
				console.log('🏪 Shops loaded:', this.shopList);
				
				// Load dynamic fields for each shop
				this.loadShopDynamicFields();
			} else {
				console.error('❌ Failed to load shops:', data);
			}
		});
	}

	/**
	 * Load dynamic fields for all shops
	 */
	loadShopDynamicFields(): void {
		const shopPromises = this.shopList.map(shop => 
			this._portalService.getPortalById(shop._id).toPromise()
				.then((res: any) => {
					if (res?.data && res.data.dynamic_fields) {
						this.shopDynamicFields[shop._id] = res.data.dynamic_fields;
					} else {
						this.shopDynamicFields[shop._id] = [];
					}
				})
				.catch(err => {
					this.shopDynamicFields[shop._id] = [];
				})
		);

		Promise.all(shopPromises).then(() => {
			this._changeDetectorRef.markForCheck();
		});
	}

	/**
	 * Toggle shop selection
	 */
	toggleShopSelection(shopId: string, event: any): void {
		const isChecked = event.target.checked;
		
		if (isChecked) {
			this.selectedShops.push(shopId);
		} else {
			const index = this.selectedShops.indexOf(shopId);
			if (index > -1) {
				this.selectedShops.splice(index, 1);
			}
		}
	}

	/**
	 * Check if shop is selected
	 */
	isShopSelected(shopId: string): boolean {
		return this.selectedShops.includes(shopId);
	}

	/**
	 * Get dynamic fields for a shop
	 */
	getShopDynamicFields(shopId: string): any[] {
		const fields = this.shopDynamicFields[shopId] || [];
		console.log(`🔍 getShopDynamicFields(${shopId}) =`, fields);
		return fields;
	}

	/**
	 * Track by function for shop ngFor
	 */
	trackByShopFn(index: number, shop: any): any {
		return shop._id;
	}

	/**
	 * Check if shop feature is enabled
	 */
	isShopEnabled(shopId: string): boolean {
		return this.selectedShops.includes(shopId);
	}

	/**
	 * Toggle shop feature
	 */
	toggleShopFeature(shopId: string, checked: boolean): void {
		if (checked) {
			if (!this.selectedShops.includes(shopId)) {
				this.selectedShops.push(shopId);
			}
		} else {
			const index = this.selectedShops.indexOf(shopId);
			if (index > -1) {
				this.selectedShops.splice(index, 1);
			}
		}
	}

	/**
	 * Check if shop has usage limit
	 */
	hasShopUsageLimit(shopId: string): boolean {
		return this.usageLimitConcentCheckboxes['shop_' + shopId] || false;
	}

	/**
	 * Toggle shop usage limit
	 */
	/**
	 * Check if custom field is enabled
	 */
	isCustomFieldEnabled(shopId: string, fieldName: string): boolean {
		const result = this.selectedCustomFields[shopId]?.includes(fieldName) || false;
		console.log(`🔍 isCustomFieldEnabled(${shopId}, ${fieldName}) = ${result}`);
		console.log(`🔍 selectedCustomFields[${shopId}]:`, this.selectedCustomFields[shopId]);
		return result;
	}

	/**
	 * Toggle custom field selection
	 */
	toggleCustomField(shopId: string, fieldName: string, checked: boolean): void {
		if (!this.selectedCustomFields[shopId]) {
			this.selectedCustomFields[shopId] = [];
		}
		
		if (checked) {
			if (!this.selectedCustomFields[shopId].includes(fieldName)) {
				this.selectedCustomFields[shopId].push(fieldName);
			}
		} else {
			const index = this.selectedCustomFields[shopId].indexOf(fieldName);
			if (index > -1) {
				this.selectedCustomFields[shopId].splice(index, 1);
			}
		}
	}

	/**
	 * Store shop and custom field data in database
	 */
	storeShopDataForPlan(): void {
		const planShopData = {
			planId: this.planId || 'new',
			selectedShops: this.selectedShops,
			shopDynamicFields: this.shopDynamicFields,
			selectedCustomFields: this.selectedCustomFields
		};
		
		// Save to database
		this._planShopService.savePlanShopData(planShopData).subscribe({
			next: (response) => {
				console.log('Shop data saved to database:', response);
			},
			error: (error) => {
				console.error('Error saving shop data to database:', error);
				// Fallback to localStorage if database fails
				localStorage.setItem(`plan_shop_data_${this.planId || 'new'}`, JSON.stringify(planShopData));
			}
		});
	}

	/**
	 * Load shop and custom field data from database
	 */
	loadShopDataForPlan(): void {
		if (this.planId) {
			console.log('Fetching shop data for plan ID:', this.planId);
			this._planShopService.getPlanShopData(this.planId).subscribe({
				next: (planShopData) => {
					console.log('Shop data loaded successfully:', planShopData);
					this.selectedShops = planShopData.selectedShops || [];
					this.shopDynamicFields = planShopData.shopDynamicFields || {};
					this.selectedCustomFields = planShopData.selectedCustomFields || {};
					console.log('Updated selectedShops:', this.selectedShops);
					console.log('Updated selectedCustomFields:', this.selectedCustomFields);
					this._changeDetectorRef.markForCheck();
				},
				error: (error) => {
					console.error('Error loading shop data from database:', error);
					// Fallback to localStorage if database fails
					console.log('Trying fallback to localStorage...');
					const storedData = localStorage.getItem(`plan_shop_data_${this.planId}`);
					if (storedData) {
						const planShopData = JSON.parse(storedData);
						this.selectedShops = planShopData.selectedShops || [];
						this.shopDynamicFields = planShopData.shopDynamicFields || {};
						this.selectedCustomFields = planShopData.selectedCustomFields || {};
						console.log('Loaded from localStorage:', planShopData);
						this._changeDetectorRef.markForCheck();
					} else {
						console.log('No data found in localStorage either');
					}
				}
			});
		} else {
			console.log('No planId available for loading shop data');
		}
	}

	/**
	 * Test method to verify database operations
	 */
	testDatabaseConnection(): void {
		console.log('🧪 Testing database connection...');
		
		const testData = {
			planId: 'test-plan-' + Date.now(),
			selectedShops: ['test-shop-1'],
			shopDynamicFields: {
				'test-shop-1': [{ name: 'test-field', type: 'text', value: 'test-value' }]
			},
			selectedCustomFields: {
				'test-shop-1': ['test-field']
			}
		};
		
		console.log('🧪 Saving test data:', testData);
		
		this._planShopService.savePlanShopData(testData).subscribe({
			next: (saveResponse) => {
				console.log('✅ Test data saved:', saveResponse);
				
				// Now try to retrieve it
				this._planShopService.getPlanShopData(testData.planId).subscribe({
					next: (getResponse) => {
						console.log('✅ Test data retrieved:', getResponse);
					},
					error: (getError) => {
						console.error('❌ Error retrieving test data:', getError);
					}
				});
			},
			error: (saveError) => {
				console.error('❌ Error saving test data:', saveError);
			}
		});
	}

}
