import { Route, Routes } from '@angular/router';
import { BannedComponent } from './banned.component';

export const bannedRoute: Route[] = [
    {
        path: '',
        pathMatch: 'full',
        component: BannedComponent,
    },
];
