import { Route } from '@angular/router';
import { UsersComponent } from './user.component';
import { UserListComponent } from './list/list.component';
import { UserResolver, SellersSellerResolver } from './user.resolvers';
import { UserDetailsComponent } from './details/details.component';

export const sellersRoutes: Route[] = [
    {
        path: '',
        component: UsersComponent,
        resolve: {
            tasks: UserResolver,
        },
        children: [
            {
                path: '',
                component: UserListComponent,

                children: [
                    {
                        path: ':id',
                        component: UserDetailsComponent,
                        resolve: {
                            task: SellersSellerResolver,
                        },
                    },
                    {
                        path: 'edit/:id',
                        component: UserDetailsComponent,
                    },
                ]
            }
        ]
    }
];
