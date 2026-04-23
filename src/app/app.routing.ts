import { Route } from '@angular/router';
import { AuthGuard } from 'app/core/auth/guards/auth.guard';
import { NoAuthGuard } from 'app/core/auth/guards/noAuth.guard';
import { LayoutComponent } from 'app/layout/layout.component';
import { InitialDataResolver } from 'app/app.resolvers';
import { PermissionAuthGuard } from './core/auth/guards/permission-auth.guard';

// @formatter:off
/* eslint-disable max-len */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
export const appRoutes: Route[] = [

    // Redirect empty path to '/dashboards/project'
    { path: '', pathMatch: 'full', redirectTo: 'sign-in' },

    // Redirect signed-in user to the '/dashboard'

    // Auth routes for users
    {
        path: '',
        // canMatch: [NoAuthGuard],
        canActivate: [NoAuthGuard],
        canActivateChild: [NoAuthGuard],
        component: LayoutComponent,
        data: {
            layout: 'empty'
        },
        children: [
            {
                path: 'confirmation-required',
                loadChildren: () =>
                    import('app/modules/auth/confirmation-required/confirmation-required.module')
                        .then(m => m.AuthConfirmationRequiredModule)
            },
            {
                path: 'forgot-password',
                loadChildren: () =>
                    import('app/modules/auth/forgot-password/forgot-password.module')
                        .then(m => m.AuthForgotPasswordModule)
            },
            {
                path: 'reset-password',
                loadChildren: () =>
                    import('app/modules/auth/reset-password/reset-password.module')
                        .then(m => m.AuthResetPasswordModule)
            },
            {
                path: 'sign-in',
                loadChildren: () =>
                    import('app/modules/auth/sign-in/sign-in.module')
                        .then(m => m.AuthSignInModule)
            },
            {
                path: 'sign-up',
                loadChildren: () =>
                    import('app/modules/auth/sign-up/sign-up.module')
                        .then(m => m.AuthSignUpModule)
            }
        ]
    },

    // Auth routes for authenticated users
    {
        path: '',
        // canMatch: [AuthGuard],
        canActivate: [AuthGuard],
        canActivateChild: [AuthGuard],
        component: LayoutComponent,
        data: {
            layout: 'empty'
        },
        children: [
            {
                path: 'sign-out',
                loadChildren: () =>
                    import('app/modules/auth/sign-out/sign-out.module')
                        .then(m => m.AuthSignOutModule)
            }
        ]
    },

    // Admin routes
    {
        path: '',
        canActivate: [AuthGuard],
        canActivateChild: [AuthGuard],
        component: LayoutComponent,
        resolve: {
            initialData: InitialDataResolver,
        },

        children: [
            // Dashboard
            {
                path: 'dashboard',
                pathMatch: 'full',
                loadChildren: () =>
                    import('app/modules/admin/dashboard/dashboard.module')
                        .then(m => m.DashboardModule)
            },
            {
                path: 'authorization-workflow',
                canActivate: [PermissionAuthGuard],
                pathMatch: 'full',
                loadChildren: () =>
                    import('app/modules/admin/authorization-workflow/authorization-workflow.module')
                        .then(m => m.AuthorizationWorkflowModule)
            },
            {
                path: 'master',
                loadChildren: () =>
                    import('app/modules/admin/master/master.module')
                        .then(m => m.MasterModule)
            },
            {
                path: 'profile',
                loadChildren: () =>
                    import('app/modules/admin/pages/profile/profile.module').then(
                        m => m.ProfileModule
                    ),
            },
            {
                path: ':sellerId/master',
                loadChildren: () =>
                    import('app/modules/admin/master/master.module')
                        .then(m => m.MasterModule)
            },
            {
                path: ':sellerId/authorization-workflow',
                canActivate: [PermissionAuthGuard],
                pathMatch: 'full',
                loadChildren: () =>
                    import('app/modules/admin/authorization-workflow/authorization-workflow.module')
                        .then(m => m.AuthorizationWorkflowModule)
            },
            {
                path: ':sellerId/dashboard',
                pathMatch: 'full',
                loadChildren: () =>
                    import('app/modules/admin/dashboard/dashboard.module')
                        .then(m => m.DashboardModule)
            },
            // 404 & Catch all
            {
                path: '404-not-found',
                pathMatch: 'full', loadChildren: () =>
                    import('app/modules/admin/pages/error/error-404/error-404.module')
                        .then(m => m.Error404Module)
            },

            {
                path: '**',
                redirectTo: '404-not-found'
            }
        ]
    },

];
