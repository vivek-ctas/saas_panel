import { Injectable } from '@angular/core';
import { FuseNavigationItem } from '@fuse/components/navigation';
import { Navigation } from 'app/core/navigation/navigation.types';
import { BehaviorSubject, filter, map, Observable, of, ReplaySubject } from 'rxjs';
import { cloneDeep } from 'lodash';
import { defaultNavigation } from './navigation.data';
import { LocalStorageService } from '../local/local-storage.service';
import { UserSessionsService } from '../session/user-sessions.service';
import { RoleService } from '../manage-role/role.service';

@Injectable({
    providedIn: 'root',
})
export class NavigationService {
    isSuperAdmin: boolean = false;
    isPremisesUser: boolean = false;
    adminNavAllow = [
        'seller', 'dashboard', 'shop', 'manage-seller', 'manage-user', 'admin-inventory', 'system-log', 'amazon-inventory', 'amazon.inventory', 'manage-role', 'manage-plan', 'coupon',
    ];
    userNavAllow = [
        'dashboard', 'authorization-workflow', 'manage-seller-user', 'manage-seller-role', 'catalog', 'general-setting', 'amazon', 'amazon.inventory', 'tag-setting', 'system-log'
    ];
    sectionMap = {
        Sellers: ['dashboard', 'seller', 'manage-seller', 'system-log'],
        Portal: ['dashboard', 'shop', 'system-log'],
        User: ['dashboard', 'manage-user', 'system-log'],
        Role: ['dashboard', 'manage-role', 'system-log'],
        SellerRole: ['dashboard', 'manage-seller-role', 'system-log'],
        SellerUser: ['dashboard', 'manage-seller-user', 'system-log'],
        Plan: ['dashboard', 'manage-plan', 'system-log'],
    };
    private _navigation: ReplaySubject<Navigation> = new ReplaySubject<Navigation>(1);
    private _userNavigation: ReplaySubject<Navigation> = new ReplaySubject<Navigation>(1);
    private readonly _compactNavigation: FuseNavigationItem[] = defaultNavigation;
    private _defaultNavigation: FuseNavigationItem[] = defaultNavigation;
    private navigationItems: FuseNavigationItem[] = [];
    private _badges = new BehaviorSubject<any>(null);
    private userRole = new BehaviorSubject<any>(null);
    private roleData = new BehaviorSubject<any>(null);

    constructor(
        private _localStorageService: LocalStorageService, // Inject your local service for user info
        private _userSessionService: UserSessionsService,
        private _roleService: RoleService
    ) {
        const currentUser = this._localStorageService.getItem('user');
        this.isSuperAdmin = currentUser?.isSuperAdmin ?? false;
        this.isPremisesUser = currentUser?.isPremisesUser ?? false;
        this._userSessionService.currentSellerId$
            .pipe(filter(sellerId => !!sellerId)) // ensure sellerId is truthy
            .subscribe(() => {
                this.get();
            });

    }

    get badges$(): Observable<Navigation> {
        return this._badges.asObservable();
    }

    get userData(): Observable<any> {
        return this.userRole.asObservable();
    }
    get userRoleData(): Observable<any> {
        return this.roleData.asObservable();
    }
    get navigation$(): Observable<Navigation> {
        return this._navigation.asObservable();
    }

    get userNavigation$(): Observable<Navigation> {
        return this._userNavigation.asObservable();
    }


    get(): Observable<Navigation> {
        this.navigationItems = defaultNavigation;
        const currentUser = this._userSessionService.getCurrentUser();
        const isImpersonate = this._userSessionService.getCurrentSellerId();
        this.isSuperAdmin = currentUser?.isSuperAdmin ?? false;
        this.isPremisesUser = currentUser?.isPremisesUser ?? false;


        if (this.isSuperAdmin || this.isPremisesUser) {
            const adminNavAllow = this.adminNavAllow;
            if (this.isPremisesUser && !this.isSuperAdmin) {
                return this._roleService.getRoleById(currentUser?.role).pipe(
                    map((data: any): Navigation => {
                        if (data.status === 200) {
                            this.roleData.next(data.data);
                            const navgationSet = new Set();

                            if (Array.isArray(data.data?.permissions)) {
                                data.data.permissions.forEach((item) => {
                                    Array.isArray(this.sectionMap?.[item.section_name]) && this.sectionMap[item.section_name].forEach(e => navgationSet.add(e));
                                });
                            }

                            const adminNavAllow = [...navgationSet];
                            this.navigationItems = this._defaultNavigation.filter(ele => adminNavAllow.includes(ele.id));

                            const compact = cloneDeep(this._compactNavigation).filter((compactNavItem) => {
                                compactNavItem['type'] = compactNavItem.children ? 'aside' : 'basic';
                                let match = false;
                                this._defaultNavigation.forEach((defaultNavItem) => {
                                    if (defaultNavItem.id === compactNavItem.id) {
                                        compactNavItem.children = cloneDeep(defaultNavItem.children);
                                        match = true;
                                    }
                                });
                                return match;
                            });

                            const navigationItem: Navigation = {
                                compact,
                                default: cloneDeep(this.navigationItems),
                                futuristic: cloneDeep(this.navigationItems),
                                horizontal: cloneDeep(this.navigationItems),
                            };
                            this._navigation.next(navigationItem);
                            return navigationItem;
                        }

                        return {
                            compact: [],
                            default: [],
                            futuristic: [],
                            horizontal: [],
                        };
                    })
                );
            }
            else {
                // For SuperAdmin, also get role data from database
                if (currentUser?.role) {
                    return this._roleService.getRoleById(currentUser.role).pipe(
                        map((data: any): Navigation => {
                            if (data.status === 200) {
                                this.roleData.next(data.data);
                                const navgationSet = new Set();

                                if (Array.isArray(data.data?.permissions)) {
                                    data.data.permissions.forEach((item) => {
                                        Array.isArray(this.sectionMap?.[item.section_name]) && this.sectionMap[item.section_name].forEach(e => navgationSet.add(e));
                                    });
                                }

                                const adminNavAllow = [...navgationSet];
                                this.navigationItems = this._defaultNavigation.filter(ele => adminNavAllow.includes(ele.id));

                                const compact = cloneDeep(this._compactNavigation).filter((compactNavItem) => {
                                    compactNavItem['type'] = compactNavItem.children ? 'aside' : 'basic';
                                    let match = false;
                                    this._defaultNavigation.forEach((defaultNavItem) => {
                                        if (defaultNavItem.id === compactNavItem.id) {
                                            compactNavItem.children = cloneDeep(defaultNavItem.children);
                                            match = true;
                                        }
                                    });
                                    return match;
                                });

                                const navigationItem: Navigation = {
                                    compact,
                                    default: cloneDeep(this.navigationItems),
                                    futuristic: cloneDeep(this.navigationItems),
                                    horizontal: cloneDeep(this.navigationItems),
                                };
                                this._navigation.next(navigationItem);
                                return navigationItem;
                            }

                            return {
                                compact: [],
                                default: [],
                                futuristic: [],
                                horizontal: [],
                            };
                        })
                    );
                } else {
                    // SuperAdmin with no role - set empty permissions
                    this.roleData.next({ _id: 'super-admin', name: 'Super Admin', permissions: [] });

                    this.navigationItems = this._defaultNavigation.filter(ele => adminNavAllow.includes(ele.id));
                    const compact = this.buildCompactNavigation();

                    const navigationItem: Navigation = {
                        compact,
                        default: cloneDeep(this.navigationItems),
                        futuristic: cloneDeep(this.navigationItems),
                        horizontal: cloneDeep(this.navigationItems),
                    };

                    this._navigation.next(navigationItem);
                    return of(navigationItem);
                }
            }
        } else {
            // For normal users, also get role data from database if role exists
            if (currentUser?.role) {
                return this._roleService.getRoleById(currentUser.role).pipe(
                    map((data: any): Navigation => {
                        if (data.status === 200) {
                            this.roleData.next(data.data);
                        } else {
                            // Set empty permissions if role not found
                            this.roleData.next({ _id: currentUser.role, name: 'User', permissions: [] });
                        }

                        this.navigationItems = this._defaultNavigation.filter(ele => this.userNavAllow.includes(ele.id)).map((item) => {
                            if (!isImpersonate) { return item; }

                            const userId = currentUser?.id || '';
                            const newItem = { ...item };

                            if (newItem.link) { newItem.link = `/${userId}${newItem.link}`; }
                            if (newItem.id) { newItem.id += `/${userId}`; }
                            if (newItem.children?.length) {
                                newItem.children = newItem.children.map(child => ({
                                    ...child,
                                    link: `/${userId}${child.link}`
                                }));
                            }

                            return newItem;
                        }).filter(Boolean);

                        const compact = this.buildCompactNavigation();

                        const navigationItem: Navigation = {
                            compact,
                            default: cloneDeep(this.navigationItems),
                            futuristic: cloneDeep(this.navigationItems),
                            horizontal: cloneDeep(this.navigationItems),
                        };

                        this._navigation.next(navigationItem);
                        return navigationItem;
                    })
                );
            } else {
                // Normal user with no role - set empty permissions
                this.roleData.next({ _id: 'normal-user', name: 'User', permissions: [] });

                this.navigationItems = this._defaultNavigation.filter(ele => this.userNavAllow.includes(ele.id)).map((item) => {
                    if (!isImpersonate) { return item; }

                    const userId = currentUser?.id || '';
                    const newItem = { ...item };

                    if (newItem.link) { newItem.link = `/${userId}${newItem.link}`; }
                    if (newItem.id) { newItem.id += `/${userId}`; }
                    if (newItem.children?.length) {
                        newItem.children = newItem.children.map(child => ({
                            ...child,
                            link: `/${userId}${child.link}`
                        }));
                    }

                    return newItem;
                }).filter(Boolean);

                const compact = this.buildCompactNavigation();

                const navigationItem: Navigation = {
                    compact,
                    default: cloneDeep(this.navigationItems),
                    futuristic: cloneDeep(this.navigationItems),
                    horizontal: cloneDeep(this.navigationItems),
                };

                this._navigation.next(navigationItem);
                return of(navigationItem);
            }
        }
    }

    private buildCompactNavigation(): FuseNavigationItem[] {
        return cloneDeep(this._compactNavigation).filter((compactNavItem) => {
            compactNavItem['type'] = compactNavItem.children ? 'aside' : 'basic';
            let match = false;
            this._defaultNavigation.forEach((defaultNavItem) => {
                if (defaultNavItem.id === compactNavItem.id) {
                    compactNavItem.children = cloneDeep(defaultNavItem.children);
                    match = true;
                }
            });
            return match;
        });
    }

    //  get(): Observable<Navigation> {
    //     this.navigationItems = defaultNavigation;
    //     const currentUser = this._userSessionService.getCurrentUser();
    //     const isImporsonate = this._userSessionService.getCurrentSellerId()
    //     this.isSuperAdmin = currentUser?.isSuperAdmin ?? false;
    //     this.isPremisesUser = currentUser?.isPremisesUser ?? false
    //     const navgationSet = new Set<string>();
    //     if (this.isSuperAdmin || this.isPremisesUser) {
    //         let adminNavAllow = this.adminNavAllow

    //         if (this.isPremisesUser && !this.isSuperAdmin) {
    //             this._roleService.getRoleById(currentUser?.role).subscribe((data: any) => {
    //                 if (data.status === 200) {
    //                     this.roleData.next(data.data)
    //                     if (data.data && data.data.permissions && Array.isArray(data.data.permissions)) {
    //                         const { permissions } = data.data
    //                         permissions.forEach(item => {
    //                             this.sectionMap[item.section_name].forEach(e => navgationSet.add(e))
    //                         })
    //                     }
    //                     adminNavAllow = [...navgationSet]
    //                 }
    //                 this.navigationItems = this._defaultNavigation.filter(ele => adminNavAllow.includes(ele.id));

    //                 const compact = cloneDeep(this._compactNavigation).filter((compactNavItem) => {
    //                     compactNavItem['type'] = compactNavItem.children ? 'aside' : 'basic';
    //                     let match = false;
    //                     this._defaultNavigation.forEach((defaultNavItem) => {
    //                         if (defaultNavItem.id === compactNavItem.id) {
    //                             compactNavItem.children = cloneDeep(defaultNavItem.children);
    //                             match = true;
    //                         }
    //                     });
    //                     return match;
    //                 });
    //                 const navigationItem = {
    //                     compact: compact,
    //                     default: cloneDeep(this.navigationItems),
    //                     futuristic: cloneDeep(this.navigationItems),
    //                     horizontal: cloneDeep(this.navigationItems),
    //                 };

    //                 this._navigation.next(navigationItem);
    //                 return of(navigationItem);
    //             })
    //         } else {
    //             this.navigationItems = this._defaultNavigation.filter(ele => adminNavAllow.includes(ele.id));

    //             const compact = cloneDeep(this._compactNavigation).filter((compactNavItem) => {
    //                 compactNavItem['type'] = compactNavItem.children ? 'aside' : 'basic';
    //                 let match = false;
    //                 this._defaultNavigation.forEach((defaultNavItem) => {
    //                     if (defaultNavItem.id === compactNavItem.id) {
    //                         compactNavItem.children = cloneDeep(defaultNavItem.children);
    //                         match = true;
    //                     }
    //                 });
    //                 return match;
    //             });
    //             const navigationItem = {
    //                 compact: compact,
    //                 default: cloneDeep(this.navigationItems),
    //                 futuristic: cloneDeep(this.navigationItems),
    //                 horizontal: cloneDeep(this.navigationItems),
    //             };

    //             this._navigation.next(navigationItem);
    //             return of(navigationItem);
    //         }
    //     } else {
    //         this.navigationItems = this._defaultNavigation.filter(ele => this.userNavAllow.includes(ele.id)).map(item => {
    //             if (!isImporsonate) {
    //                 return item;
    //             }
    //             const userId = currentUser?.id || "";
    //             const newItem = { ...item };
    //             if (newItem.link) {
    //                 newItem.link = `/${userId}${newItem.link}`;
    //             }
    //             if (newItem.id) {
    //                 newItem.id += `/${userId}`;
    //             }
    //             if (newItem.children && newItem.children.length) {
    //                 newItem.children = newItem.children.map(child => ({
    //                     ...child,
    //                     link: `/${userId}${child.link}`
    //                 }));
    //             }

    //             return newItem;
    //         }).filter(Boolean)

    //         const compact = cloneDeep(this._compactNavigation).filter((compactNavItem) => {
    //             compactNavItem['type'] = compactNavItem.children ? 'aside' : 'basic';
    //             let match = false;
    //             this._defaultNavigation.forEach((defaultNavItem) => {
    //                 if (defaultNavItem.id === compactNavItem.id) {
    //                     compactNavItem.children = cloneDeep(defaultNavItem.children);
    //                     match = true;
    //                 }
    //             });
    //             return match;
    //         });
    //         const navigationItem = {
    //             compact: compact,
    //             default: cloneDeep(this.navigationItems),
    //             futuristic: cloneDeep(this.navigationItems),
    //             horizontal: cloneDeep(this.navigationItems),
    //         };

    //         this._navigation.next(navigationItem);
    //         return of(navigationItem);
    //     }

    // }
}
