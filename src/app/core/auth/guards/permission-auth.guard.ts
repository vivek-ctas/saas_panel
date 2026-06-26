import { Injectable } from "@angular/core";
import {
  ActivatedRouteSnapshot,
  CanActivate,
  Router,
  RouterStateSnapshot,
} from "@angular/router";
import { Observable } from "rxjs";
import { LocalStorageService } from "app/core/local/local-storage.service";

@Injectable({
  providedIn: "root",
})
export class PermissionAuthGuard implements CanActivate {
  isSuperAdmin: boolean = false;
  /**
   * Constructor
   */
  constructor(
    private _localStorageService: LocalStorageService,
    private _router: Router,
  ) {}

  // -----------------------------------------------------------------------------------------------------
  // @ Public methods
  // -----------------------------------------------------------------------------------------------------

  /**
   * Can activate
   *
   * @param route
   * @param state
   */
  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
  ): Observable<boolean> | Promise<boolean> | boolean {
    const currentUser = this._localStorageService.getItem("user");

    this.isSuperAdmin =
      currentUser?.isPremisesUser || currentUser?.isSuperAdmin || false;
    if (this.isSuperAdmin && state.url !== "/authorization-workflow") {
      return true;
    } else if (!this.isSuperAdmin && state.url === "/authorization-workflow") {
      return true;
    } else if (state.url.includes("/amazon-inventory")) {
      return true;
    } else if (this.isSuperAdmin && state.url.includes("/manage-role")) {
      return true;
    } else if (this.isSuperAdmin && state.url.includes("/manage-plan")) {
      return true;
    } else if (this.isSuperAdmin && state.url.includes("/master/contact")) {
      return true;
    } else {
      this._router.navigate(["/dashboard"]);
      return false;
    }
  }
}
