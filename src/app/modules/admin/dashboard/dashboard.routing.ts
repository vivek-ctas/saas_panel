import { Route } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { SellerSettingResolver } from '../master/master-catalog/master-catalog.resolver';

export const dashboardRoutes: Route[] = [
    {
        path: '',
        component: DashboardComponent,
        resolve:{
            sellerSetting: SellerSettingResolver
        }
    }
];
