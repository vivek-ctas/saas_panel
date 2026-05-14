import { Component, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup, NgForm, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { fuseAnimations } from '@fuse/animations';
import { FuseAlertType } from '@fuse/components/alert';
import { FuseUtilsService } from '@fuse/services/utils';
import { AuthService } from 'app/core/auth/auth.service';

@Component({
    standalone: false,
    selector: 'auth-sign-in',
    templateUrl: './sign-in.component.html',
    styleUrls: ['./sign-in.component.scss'],
    encapsulation: ViewEncapsulation.None,
    animations: fuseAnimations
})
export class AuthSignInComponent implements OnInit {
    @ViewChild('signInNgForm') signInNgForm: NgForm;

    alert: { type: FuseAlertType; message: string } = {
        type: 'success',
        message: ''
    };
    signInForm: UntypedFormGroup;
    showAlert = false;

    /**
     * Constructor
     */
    constructor(
        private _authService: AuthService,
        private _formBuilder: UntypedFormBuilder,
        private _router: Router,
        private _utilService: FuseUtilsService,
    ) {
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        // Create the form
        this.signInForm = this._formBuilder.group({
            email: ['', [Validators.required, Validators.email]],
            password: ['', Validators.required],
            // rememberMe: [false]
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Sign in
     */
    // signIn(event: Event): void {
    //     // Prevent the form from refreshing the page
    //     event.preventDefault();

    //     // Return if the form is invalid
    //     if (this.signInForm.invalid)
    //     {
    //         return;
    //     }

    //     // Disable the form
    //     this.signInForm.disable();

    //     // Hide the alert
    //     this.showAlert = false;

    //     // Sign in
    //     this._authService.signIn(this.signInForm.value)
    //         .subscribe({
    //             next: () => {
    //                 // Navigate to the dashboard
    //                 this._router.navigateByUrl('dashboard');
    //             },
    //             error: (err) => {
    //                 // Re-enable the form
    //                 // this.signInForm.enable();
    //                 this.showErrorMessage(err);
    //             }
    //         });
    // }
    signInSeller(): void {
        // Prevent the form from refreshing the page

        // Return if the form is invalid
        if (this.signInForm.invalid) {
            return;
        }

        // Disable the form to prevent further input during submission
        this.signInForm.disable();

        // Hide the alert message
        this.showAlert = false;

        // Sign in
        this._authService.signIn(this.signInForm.value)
            .subscribe({

                next: () => {
                    // Navigate to the dashboard after successful sign-in
                    this._router.navigateByUrl('dashboard');
                },
                error: (err) => {
                    // Handle error and show error message
                    // if (err) {
                    //     this._utilService.onError(err.error.message || 'Wrong email or password');
                    // }
                    this.showErrorMessage(err);
                    // Make sure the form remains disabled to prevent resubmission
                    // Do not re-enable form until the user takes an action (e.g., fixing the input)
                    this.signInForm.enable(); // This line should remain commented out to prevent re-enabling form
                }
            });
    }

    showErrorMessage(err): void {
        if (typeof err === 'string') {
            // Set the alert
            this.alert = {
                type: 'error',
                message: err
            };

            // Show the alert
            this.showAlert = true;

            setTimeout(() => {
                this.showAlert = false;
            }, 3000);
        } else {
            // Set the alert
            this.alert = {
                type: 'error',
                message: err.error.message || 'Wrong email or password'
            };

            // Show the alert
            this.showAlert = true;
            setTimeout(() => {
                this.showAlert = false;
            }, 3000);
        }
    }

}
