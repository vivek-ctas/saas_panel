import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'environments/environment';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { UserService } from '../user/user.service';
import { LocalStorageService } from '../local/local-storage.service';
import { MasterService } from '../master.service';

@Injectable({
    providedIn: 'root',
})
export class AmazonService {
    private currentUser;
    private selectedMarketplaceId = new BehaviorSubject<string | null>(
        localStorage.getItem('selectedMarketplaceId')
    );
    private marketplaceSubject = new BehaviorSubject<any[]>([]); // ✅ Use BehaviorSubject
    public selectedMarketplaceId$ = this.selectedMarketplaceId.asObservable();
    public marketplace$ = this.marketplaceSubject.asObservable();

    constructor(
        private _httpClient: HttpClient,
        private _userService: UserService,
        private _masterService: MasterService,
        private _localService: LocalStorageService
    ) {
        this._userService.user$.subscribe((r) => {
            this.currentUser = r;
        });
    }

    setSelectedMarketplace(id: string | null): any {
        localStorage.setItem('selectedMarketplaceId', id);
        this.selectedMarketplaceId.next(id);
    }

    exchangeLWAAuthorizationCode(requestBody: any): Observable<any> {
        return this._httpClient.post(
            environment.apiBaseUrl +
                '/amz-auth/exchange-lwa-authorization-code/' +
                this.currentUser.id +
                '/' +
                this._localService.getItem('marketplace-channel'),
            requestBody
        );
    }

    storeCustomersSelectedMarketplace(requestBody: any): Observable<any> {
        return this._httpClient.post(
            environment.apiBaseUrl +
                '/amz-auth/create-marketplace-channel/' +
                this.currentUser.id,
            requestBody
        );
    }

    updateSellerCrendetials(requestBody: any): Observable<any> {
        return this._httpClient
            .post(
                environment.apiBaseUrl +
                    '/amz-auth/update-store-detail/' +
                    this.currentUser.id,
                requestBody
            )
            .pipe(
                tap((response) => {
                    if (response.status === 200) {
                        this.marketplaceSubject.next(
                            response.data.marketplaces
                        );
                    }
                    return response;
                })
            );
    }

    getSellerCrendetialsBySellerId(): any {
        return this._httpClient.get<any>(
            environment.apiBaseUrl +
                '/amz-auth/get-store-by-id/' +
                this.currentUser.id
        );
    }

    getMarketplaceBaseOnSeller(): any {
        return this._masterService
            .get('/amz-auth/get-marketplace-base-on-seller')
            .pipe(tap(response => response));
    }

    getAllProductTypeBaseOnMarketplace(marketplaceId: string): Observable<any> {
        return this._httpClient.get(
            environment.apiBaseUrl +
                '/white-label-product/get-amazon-product-type-by-marketplace/' +
                marketplaceId
        );
    }

    retrieveFileBaseOnProductType(productType: string): Observable<any> {
        return this._httpClient.get(
            environment.apiBaseUrl +
                '/white-label-product/get-file-by-amazon-product-type/' +
                this.currentUser.id +
                '/' +
                productType
        );
    }

    retrieveTemplateFileBaseOnProductType(
        productType: string,
        marketplace_id: string
    ): Observable<any> {
        return this._httpClient.get(
            environment.apiBaseUrl +
                `/white-label-product/get-template-file-amazon-product-type/${this.currentUser.id}/${productType}/${marketplace_id}`
        );
    }
    retrieveTemplateBaseOnProductType(
        productType: string,
        marketplace_id: string
    ): Observable<any> {
        return this._httpClient.get(
            environment.apiBaseUrl +
                `/white-label-product/get-amazon-product-type-schema/${this.currentUser.id}/${productType}/${marketplace_id}`
        );
    }
}
