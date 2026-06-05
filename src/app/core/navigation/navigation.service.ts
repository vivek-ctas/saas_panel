import { Injectable } from '@angular/core';
import { FuseNavigationItem } from '@fuse/components/navigation';
import { Navigation } from 'app/core/navigation/navigation.types';
import { BehaviorSubject, filter, map, Observable, of, ReplaySubject } from 'rxjs';
import { cloneDeep } from 'lodash';
import { defaultNavigation } from './navigation.data';
import { LocalStorageService } from '../local/local-storage.service';
import { UserSessionsService } from '../session/user-sessions.service';
import { RoleService } from '../manage-role/role.service';
import { SellerRoleService } from '../seller-role/seller-role.service';
import { NavigationEnd, Router } from '@angular/router';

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
    adminSectionMap: Record<string, string[]> = {
        sellers: ['dashboard', 'seller', 'manage-seller', 'system-log'],
        portal: ['dashboard', 'shop', 'system-log'],
        user: ['dashboard', 'manage-user', 'system-log'],
        role: ['dashboard', 'manage-role', 'system-log'],
        sellerrole: ['dashboard', 'manage-seller-role', 'system-log'],
        selleruser: ['dashboard', 'manage-seller-user', 'system-log'],
        plan: ['dashboard', 'manage-plan', 'system-log'],
    };
    sellerSectionMap: Record<string, string[]> = {
        dashboard: ['dashboard'],
        'manage catelog': ['catalog'],
        'manage catalog': ['catalog'],
        selleruser: ['manage-seller-user'],
        'seller user': ['manage-seller-user'],
        sellerrole: ['manage-seller-role'],
        'seller role': ['manage-seller-role'],
        'authorization workflow': ['authorization-workflow'],
        authorizationworkflow: ['authorization-workflow'],
        amazon: ['amazon'],
        'amazon inventory': ['amazon'],
        amazoninventory: ['amazon'],
        'amazon compliance': ['amazon'],
        amazoncompliance: ['amazon'],
        compliance: ['amazon'],
        'tag setting': ['tag-setting'],
        tagsetting: ['tag-setting'],
        'general setting': ['general-setting'],
        generalsetting: ['general-setting'],
        'system log': ['system-log'],
        systemlog: ['system-log'],
    };
    private readonly sellerRouteSectionMap: Record<string, string[]> = {
        '/dashboard': ['dashboard'],
        '/master/master-catalog': ['manage catelog', 'manage catalog'],
        '/master/seller-user': ['selleruser', 'seller user'],
        '/master/seller-role': ['sellerrole', 'seller role'],
        '/authorization-workflow': ['authorization workflow', 'authorizationworkflow'],
        '/master/amazon-inventory': ['amazon inventory', 'amazoninventory', 'amazon'],
        'master/amazon/compliance': ['amazon compliance', 'amazoncompliance', 'compliance', 'amazon'],
        '/master/tag-setting': ['tag setting', 'tagsetting'],
        '/master/general-setting': ['general setting', 'generalsetting'],
        '/master/system-logs': ['system log', 'systemlog'],
    };
    private _navigation: ReplaySubject<Navigation> = new ReplaySubject<Navigation>(1);
    private _userNavigation: ReplaySubject<Navigation> = new ReplaySubject<Navigation>(1);
    private readonly _compactNavigation: FuseNavigationItem[] = defaultNavigation;
    private _defaultNavigation: FuseNavigationItem[] = defaultNavigation;
    private navigationItems: FuseNavigationItem[] = [];
    private _badges = new BehaviorSubject<any>(null);
    private userRole = new BehaviorSubject<any>(null);
    private roleData = new BehaviorSubject<any>(null);
    private adminRoleData = new BehaviorSubject<any>(null);
    private sellerRoleData = new BehaviorSubject<any>(null);
    private readonly fullSellerPermission = {
        view: true,
        add: true,
        update: true,
        delete: true,
    };

    constructor(
        private _localStorageService: LocalStorageService, // Inject your local service for user info
        private _userSessionService: UserSessionsService,
        private _roleService: RoleService,
        private _sellerRoleService: SellerRoleService,
        private _router: Router
    ) {
        const currentUser = this._localStorageService.getItem('user');
        this.isSuperAdmin = currentUser?.isSuperAdmin ?? false;
        this.isPremisesUser = currentUser?.isPremisesUser ?? false;
        this._router.events
            .pipe(filter(event => event instanceof NavigationEnd))
            .subscribe(() => {
                this.get().subscribe();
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
    get adminRoleData$(): Observable<any> {
        return this.adminRoleData.asObservable();
    }
    get sellerRoleData$(): Observable<any> {
        return this.sellerRoleData.asObservable();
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

        if (isImpersonate) {
            // Seller tab
            this.isSuperAdmin = false;
            this.isPremisesUser = false;
        } else {
            // Admin tab
            this.isSuperAdmin = currentUser?.isSuperAdmin ?? false;
            this.isPremisesUser = currentUser?.isPremisesUser ?? false;
        }

        if (this.isSuperAdmin || this.isPremisesUser) {
            if (this.isPremisesUser && !this.isSuperAdmin) {
                return this._roleService.getRoleById(currentUser?.role).pipe(
                    map((data: any): Navigation => {
                        if (data.status === 200) {
                            return this.buildAdminNavigation(data.data);
                        }

                        return this.buildEmptyNavigation();
                    })
                );
            }
            else {
                // For SuperAdmin, also get role data from database
                if (currentUser?.role) {
                    return this._roleService.getRoleById(currentUser.role).pipe(
                        map((data: any): Navigation => {
                            if (data.status === 200) {
                                return this.buildAdminNavigation(data.data);
                            }

                            return this.buildEmptyNavigation();
                        })
                    );
                } else {
                    // SuperAdmin with no role - set empty permissions
                    return of(this.buildAdminNavigation({ _id: 'super-admin', name: 'Super Admin', permissions: [] }, this.adminNavAllow));
                }
            }
        } else {
            // Seller user permissions should come from seller-role, not admin role.
            if (currentUser?.is_seller_user && (currentUser?.role || currentUser?.role_id)) {
                const sellerRoleId = currentUser?.role || currentUser?.role_id;
                return this._sellerRoleService.getSellerRoleById(sellerRoleId).pipe(
                    map((data: any): Navigation => {
                        if (data.status === 200) {
                            return this.buildSellerNavigation(data.data, isImpersonate, []);
                        }

                        return this.buildSellerNavigation({ _id: sellerRoleId, name: 'Seller User', permissions: [] }, isImpersonate, []);
                    })
                );
            } else {
                return of(this.buildSellerNavigation({ _id: 'seller-user-default', name: 'Seller User', permissions: [] }, isImpersonate, this.userNavAllow));
            }
        }
    }

    private buildAdminNavigation(role: any, fallbackAllowList: string[] = []): Navigation {
        this.adminRoleData.next(role);
        this.sellerRoleData.next(null);
        this.roleData.next(role);
        const navigationAllow = this.getAllowedNavigationIds(role?.permissions, this.adminSectionMap, fallbackAllowList);
        this.navigationItems = this._defaultNavigation.filter((ele) => navigationAllow.includes(ele.id));
        const navigationItem = this.buildNavigationResponse();
        this._navigation.next(navigationItem);
        return navigationItem;
    }

    private buildSellerNavigation(role: any, isImpersonate: string | null, fallbackAllowList: string[] = []): Navigation {
        this.adminRoleData.next(null);
        this.sellerRoleData.next(role);
        this.roleData.next(role);
        const navigationAllow = this.getAllowedNavigationIds(role?.permissions, this.sellerSectionMap, fallbackAllowList);
        this.navigationItems = this._defaultNavigation
            .filter((ele) => navigationAllow.includes(ele.id))
            .map((item) => this.mapImpersonatedNavigationItem(item, isImpersonate))
            .filter(Boolean);
        const navigationItem = this.buildNavigationResponse();
        this._navigation.next(navigationItem);
        return navigationItem;
    }

    private getAllowedNavigationIds(permissions: any[], sectionMap: Record<string, string[]>, fallbackAllowList: string[] = []): string[] {
        const navigationSet = new Set<string>();

        if (Array.isArray(permissions) && permissions.length) {
            permissions.forEach((item) => {
                const normalizedSectionName = this.normalizeSectionName(item?.section_name);
                Array.isArray(sectionMap?.[normalizedSectionName]) && sectionMap[normalizedSectionName].forEach((value) => navigationSet.add(value));
            });
        }

        return navigationSet.size ? [...navigationSet] : fallbackAllowList;
    }

    private normalizeSectionName(sectionName: string): string {
        return (sectionName || '').trim().toLowerCase().replace(/\s+/g, ' ');
    }

    private normalizeRoutePath(routePath: string): string {
        const cleanRoute = (routePath || '').split('?')[0].split('#')[0].replace(/\/+$/, '');
        const matchedRoute = Object.keys(this.sellerRouteSectionMap)
            .sort((a, b) => b.length - a.length)
            .find((route) => cleanRoute === route || cleanRoute.endsWith(route));

        return matchedRoute || cleanRoute;
    }

    getPermissionByRoute(roleData: any, routePath: string): any {
        const currentUser = this._userSessionService.getCurrentUser();
        if (currentUser && !currentUser?.is_seller_user) {
            return this.fullSellerPermission;
        }

        if (!roleData?.permissions || !Array.isArray(roleData.permissions)) {
            return {};
        }

        const sectionNames = this.sellerRouteSectionMap[this.normalizeRoutePath(routePath)] || [];
        if (!sectionNames.length) {
            return {};
        }

        return roleData.permissions.find((item: any) =>
            sectionNames.includes(this.normalizeSectionName(item?.section_name))
        ) || {};
    }

    private mapImpersonatedNavigationItem(item: FuseNavigationItem, isImpersonate: string | null): FuseNavigationItem {
        if (!isImpersonate) {
            return item;
        }

        const currentUser = this._userSessionService.getCurrentUser();
        const userId = currentUser?.id || '';
        const newItem = { ...item };

        if (newItem.link) {
            newItem.link = `/${userId}${newItem.link}`;
        }

        if (newItem.id) {
            newItem.id += `/${userId}`;
        }

        if (newItem.children?.length) {
            newItem.children = newItem.children.map((child) => ({
                ...child,
                link: `/${userId}${child.link}`
            }));
        }

        return newItem;
    }

    private buildNavigationResponse(): Navigation {
        const compact = this.buildCompactNavigation();
        return {
            compact,
            default: cloneDeep(this.navigationItems),
            futuristic: cloneDeep(this.navigationItems),
            horizontal: cloneDeep(this.navigationItems),
        };
    }

    private buildEmptyNavigation(): Navigation {
        return {
            compact: [],
            default: [],
            futuristic: [],
            horizontal: [],
        };
    }

    private buildCompactNavigation(): FuseNavigationItem[] {
        return cloneDeep(this._compactNavigation).filter((compactNavItem) => {
            compactNavItem['type'] = compactNavItem.children ? 'aside' : 'basic';
            let match = false;
            this.navigationItems.forEach((defaultNavItem) => {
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
