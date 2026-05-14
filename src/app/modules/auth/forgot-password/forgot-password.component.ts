import { Component, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup, NgForm, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { fuseAnimations } from '@fuse/animations';
import { FuseAlertType } from '@fuse/components/alert';
import { AuthService } from 'app/core/auth/auth.service';
import { FuseUtilsService } from '@fuse/services/utils';

@Component({
    standalone: false,
    selector: 'auth-forgot-password',
    templateUrl: './forgot-password.component.html',
    styleUrls: ['./forgot-password.component.scss'],
    encapsulation: ViewEncapsulation.None,
    animations: fuseAnimations
})
export class AuthForgotPasswordComponent implements OnInit {
    @ViewChild('forgotPasswordNgForm') forgotPasswordNgForm: NgForm;

    alert: { type: FuseAlertType; message: string } = {
        type: 'success',
        message: ''
    };
    forgotPasswordForm: UntypedFormGroup;
    showAlert = false;

    /**
     * Constructor
     */
    constructor(
        private _authService: AuthService,
        private _formBuilder: UntypedFormBuilder,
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
        this.forgotPasswordForm = this._formBuilder.group({
            email: ['', [Validators.required, Validators.email]]
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Send the reset link
     */
    sendResetLink(): void {
        // Return if the form is invalid
        if (this.forgotPasswordForm.invalid) {
            return;
        }

        // Disable the form
        this.forgotPasswordForm.disable();

        // Hide the alert
        this.showAlert = false;
        this._authService.forgotPassword(this.forgotPasswordForm.get('email').value)
            .subscribe({

                next: () => {
                    this.showAlert = true;
                    // Navigate to the dashboard after successful sign-in
                    this.alert = {
                        type: 'success',
                        message: 'Password reset sent! You\'ll receive an email if you are registered on our system.'
                    };
                    setTimeout(() => {
                        this.showAlert = false;
                    }, 3000);
                    this.forgotPasswordForm.enable();
                },
                error: (error) => {
                    this.showAlert = true;
                    // Handle error and show error message
                    // if (err) {
                    //     this._utilService.onError(err.error.message || 'Wrong email or password');
                    // }
                    this.alert = {
                        type: 'error',
                        message: error && error.error.message ? error.error.message : 'Email does not found! Are you sure you are already a member?'
                    };
                    setTimeout(() => {
                        this.showAlert = false;
                    }, 3000);
                    // Make sure the form remains disabled to prevent resubmission
                    // Do not re-enable form until the user takes an action (e.g., fixing the input)
                    this.forgotPasswordForm.enable(); // This line should remain commented out to prevent re-enabling form
                }
            });
    }
}
