import { Route } from '@angular/router';
import { SellersComponent } from './sellers.component';
import { SellersListComponent } from './list/list.component';
import { SellerResolver, SellersSellerResolver } from './sellers.resolvers';
import { SellerDetailsComponent } from './details/details.component';

export const sellersRoutes: Route[] = [
    {
        path: '',
        component: SellersComponent,
        resolve: {
            tasks: SellerResolver,
        },
        children: [
            {
                path: '',
                component: SellersListComponent,

                children: [
                    {
                        path: ':id',
                        component: SellerDetailsComponent,
                        resolve: {
                            task: SellersSellerResolver,
                        },
                    },
                    {
                        path: 'add',
                        component: SellerDetailsComponent,
                    },
                    {
                        path: 'edit/:id',
                        component: SellerDetailsComponent,
                    },
                ]
            }
        ]
    }
];
