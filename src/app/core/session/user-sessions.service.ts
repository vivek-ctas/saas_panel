import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { SessionStorageService } from '../local/session-storage.service';
import { LocalStorageService } from '../local/local-storage.service';
import { firstValueFrom } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Pagination } from '../pagination/pagination.types';
import { Inventory } from '../inventory/inventory.model';
import { environment } from 'environments/environment';

@Injectable({
    providedIn: 'root'
})
export class UserSessionsService {
    private _currentSellerId$ = new BehaviorSubject<string | null>(null);

    constructor(
        private _router: Router,
        private _sessionService: SessionStorageService,
        private _localService: LocalStorageService,
        private _httpClient: HttpClient
    ) {
        this._listenToRouteChanges();
    }

    // Listen to URL changes and update currentSellerId
    private _listenToRouteChanges(): void {
        this._router.events.pipe(
            filter(event => event instanceof NavigationEnd)
        ).subscribe(() => {
            const segments = this._router.url.split('/');
            const potentialId = segments[1];
            if (potentialId && /^[a-f\d]{24}$/i.test(potentialId)) {
                this._currentSellerId$.next(potentialId);
                this.getCurrentUser();
            } else {
                this._currentSellerId$.next(null);
            }
        });
    }

    // Getter for current sellerId observable
    get currentSellerId$() {
        return this._currentSellerId$.asObservable();
    }
    set setSellerId$(next: string) {
        this._currentSellerId$.next(next);
    }
    // Return current sellerId directly
    getCurrentSellerId(): string | null {
        return this._currentSellerId$.getValue();
    }

    // Check if impersonating
    isImpersonating(): boolean {
        return !!this.getCurrentSellerId();
    }

    // Return correct user based on session context
    getCurrentUser(): any {
        const sellerId = this.getCurrentSellerId();
        if (sellerId) {
            const sessionUsers = this._sessionService.getItem('userArray') || [];
            const matchedUser = sessionUsers.find((u: any) => u.id === sellerId);
            if (matchedUser) {
                return matchedUser;
            } else {
                this.fetchAndAddImpersonatedUser(sellerId);
                const sessionUsers = this._sessionService.getItem('userArray') || [];
                const matchedUser = sessionUsers.find((u: any) => u.id === sellerId);
                if (matchedUser) {
                    return matchedUser;
                } else {
                    return null;
                }
            }
        } else {
            return this._localService.getItem('user');
        }
    }
    // Return correct user based on session context
    setCurrentUser(userData: any): any {
        const sellerId = this.getCurrentSellerId();
        if (sellerId) {
            const sessionUsers = this._sessionService.getItem('userArray') || [];
            const matchedUser = sessionUsers.findIndex((u: any) => u.id === sellerId);
            if (matchedUser !== -1) {
                sessionUsers[matchedUser] = userData;
                this._sessionService.setItem('userArray', sessionUsers);
                return true;
            }
        } else {
            this._localService.setItem('user', userData);
        }
    }
    async IsUserExistInSession(sellerId: string) {
        if (sellerId) {
            const sessionUsers = this._sessionService.getItem('userArray') || [];
            const matchedUser = sessionUsers.find((u: any) => u.id === sellerId);
            if (matchedUser) {
                return matchedUser;
            } else {
                return null;
            }
        }
        return null;
    }
    // Fetch and append impersonated seller to session

    async fetchAndAddImpersonatedUser(sellerId: string): Promise<void> {
        const query = { seller_id: sellerId };

        try {
            const res: any = await firstValueFrom(
                this.getAllInventoryForAdmin(1, 1, 'createdAt', 'desc', '', query)
            );

            if (res?.data) {
                const userArray = this._sessionService.getItem('userArray') || [];
                userArray.push(res.data);

                const id = res.data.id || res.data._id;
                if (id) {
                    this._currentSellerId$.next(id);
                }

                this._sessionService.setItem('userArray', userArray);
            }
        } catch (err) {
            console.error('Failed to fetch impersonated user:', err);
        }
    }


    // Force switch user (for tab switching etc.)
    setActiveSellerId(sellerId: string): void {
        this._currentSellerId$.next(sellerId);
    }

    getLocalUser() {
        return this._localService.getItem('user')?.id || '';
    }

    getPermissionSellerId(): string {
        const currentUser = this.getCurrentUser();
        return currentUser?.seller_id || currentUser?.id || this.getLocalUser() || '';
    }

    getAllInventoryForAdmin(
        page: number = 1,
        size: number = 100,
        sort: string = 'createdAt',
        order: 'asc' | 'desc' | '' = 'desc',
        search: string = '',
        filterQuery: any = {}
    ): Observable<{ pagination: Pagination; data: Inventory[] }> {
        return this._httpClient
            .get<{ pagination: Pagination; data: Inventory[] }>(
                `${environment.apiBaseUrl}/inventory/get-all-inventory-list-for-admin`,
                {
                    params: {
                        page: page,
                        limit: size,
                        sortBy: `${sort}:${order || 'desc'}`,
                        search,
                        ...filterQuery,
                    },
                    headers: {
                        premisesUser: this.getLocalUser()
                    }
                }
            );
    }

}
