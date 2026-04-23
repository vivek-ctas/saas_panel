export interface User {
    _id: string;
    name?: string;
    status?: string;
    first_name: string;
    last_name: string;
    contact_no: number;
    role_id: string;
    conatact_no: number;
    email: string;
    isSuperAdmin: boolean;
    avatar?: string;
    token: string;
    password?: string;
    dob: string;
    bank_name: string;
    bank_account_no: any;
    business_address: string;
    profileImgUrl: string;
}
