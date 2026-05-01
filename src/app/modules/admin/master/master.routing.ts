import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PermissionAuthGuard } from 'app/core/auth/guards/permission-auth.guard';

const routes: Routes = [
    {
        path: '',
        children: [
            {
                path: 'seller',
                canActivate: [PermissionAuthGuard],
                loadChildren: () =>
                    import('./sellers/sellers.module').then(
                        m => m.SellersModule
                    ),
            },
            {
                path: 'user',
                canActivate: [PermissionAuthGuard],
                loadChildren: () =>
                    import('./user/user.module').then(
                        m => m.UsersModule
                    ),
            },
            {
                path: 'seller-user',
                // canActivate: [PermissionAuthGuard],
                loadChildren: () =>
                    import('./seller-user/seller-user.module').then(
                        m => m.SellerUsersModule
                    ),
            },
            {
                path: 'seller-role',
                loadChildren: () =>
                    import('./seller-role/seller-role.module').then(
                        m => m.SellerRoleModule
                    ),
            },
            {
                path: 'master-catalog',
                loadChildren: () =>
                    import('./master-catalog/master-catalog.module').then(
                        m => m.MasterCatalogModule
                    ),
            },
            {
                path: 'portal',
                canActivate: [PermissionAuthGuard],
                loadChildren: () =>
                    import('./portal/portal.module').then(
                        m => m.portalModule
                    ),
            },
            // {
            //     path: 'admin-inventory',
            //     canActivate: [PermissionAuthGuard],
            //     loadChildren: () =>
            //         import('./admin-inventory/admin-inventory.module').then(
            //             m => m.AdminInventoryModule
            //         ),
            // },
            {
                path: 'tag-setting',
                loadChildren: () =>
                    import('./tag/tag.module').then(m => m.TagModule),
            },
            {
                path: 'general-setting',
                loadChildren: () =>
                    import('./general-setting/general-setting.module').then(
                        m => m.GeneralSettingsModule
                    ),
            },
            {
                path: 'amazon-inventory',
                canActivate: [PermissionAuthGuard],
                loadChildren: () =>
                    import(
                        './amazon/amazon-inventory/amazon-inventory.module'
                    ).then(m => m.AmazonInventoryModule),
            },
            {
                path: 'notify-inventory',
                loadChildren: () =>
                    import(
                        './amazon/notify-inventory/notify-inventory.module'
                    ).then(m => m.NotifyInventoryModule),
            },
            {
                path: 'amazon/compliance',
                loadChildren: () =>
                    import('./banned/banned.module').then(
                        m => m.BannedModule
                    ),
            },
            {
                path: 'system-logs',
                loadChildren: () =>
                    import('./system-log/system-log.module').then(
                        m => m.SystemLogModule
                    ),
            },
            {
                path: 'manage-role',
                canActivate: [PermissionAuthGuard],
                loadChildren: () =>
                    import('./role/role.module').then(
                        m => m.RoleModule
                    ),
            },
            {
                path: 'manage-plan',
                canActivate: [PermissionAuthGuard],
                loadChildren: () =>
                    import('./plan/plan.module').then(
                        m => m.PlanModule
                    ),
            },
            {
                path: 'coupon',
                canActivate: [PermissionAuthGuard],
                loadChildren: () =>
                    import('./coupon/coupon.module').then(
                        m => m.CouponModule
                    ),
            },
        ],
    },

];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class MasterRoutingModule { }
