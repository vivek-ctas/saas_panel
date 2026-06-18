type aggegateFeature = { name: string; _id?: string }[];
export interface Plan {
  _id: string;
  name: string;
  status: number;
  sections: string[];
  createdAt: string;
  updatedAt: string;
  permissions: { section_name: string, feature_name: string }[];
  discount: number;
  price_yearly: number;
  quarterly_price: number;
}
export interface CreatePlan {
  name: string;
  desc: string;
  price: number;
  currency: string;
  interval: string;
  trial_days: number;
  marketing_features: string[];
  features: FeatureUsage[];
  is_custom_plan: boolean;
  is_popular: boolean;
  discount: number;
  price_yearly: number;
  quarterly_price: number;
}
export interface FeatureUsage {
  feature_id: string;
  usage_count: number;
}
export interface Feature {
  _id: string;
  name: string;
  status?: number;
  features: aggegateFeature;
}
export interface ResponseFeatureObject {
  data: Feature[];
  message: string;
  status: number;
}
export interface ResponsePlanObject {
  data: Plan[];
  message: string;
  status: number;
}
export interface ResponseCurrncyObject {
  data: Currency[];
  message: string;
  status: number;
}

export interface SectionPermission {
  limit: number;
  feature_id: string;
  section_id: string;
  view?: boolean;
  add?: boolean;
  delete?: boolean;
  update?: boolean;
}

export interface Currency {
  code: string;
  currency: string;
  id?: string;
}
