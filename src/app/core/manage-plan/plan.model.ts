type aggegateFeature = { name: string; _id?: string }[];
export interface Plan {
	_id: string;
	name: string; status: number; sections: string[]; createdAt: string; updatedAt: string;
	permissions: { section_name: string, feature_name: string }[]
}
export interface CreatePlan {
	plan: {
		price_cents: number;
		currency: string;
		interval: string;
		interval_count: number;
		name: string;
		currency_id?: string;
		is_custom_plan:boolean;
	}
	permissions: SectionPermission[];
	shopData?: {
		selectedShops: string[];
		shopDynamicFields: { [shopId: string]: any[] };
		selectedCustomFields: { [shopId: string]: string[] };
	};
}
export interface Feature {
	_id: string; name: string; status?: number;
	features: aggegateFeature;
}
export interface ResponseFeatureObject {
	data: Feature[]; message: string; status: number;
}
export interface ResponsePlanObject {
	data: Plan[]; message: string; status: number;
}
export interface ResponseCurrncyObject {
	data: Currency[]; message: string; status: number;
}

export interface SectionPermission {
	limit: number;
	feature_id: string;
	section_id: string;
	view?: boolean;
	add?: boolean;
	delete?: boolean;
	update?: boolean;
};

export interface Currency {
	code: string;
	currency: string;
	id?: string;
}
