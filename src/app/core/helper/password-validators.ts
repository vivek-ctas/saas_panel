/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { AbstractControl } from '@angular/forms';
export class PasswordValidation {

    static MatchPassword(abstract: AbstractControl): any {
        const password = abstract.get('newPassword').value;
        if (abstract.get('confirmPassword').touched || abstract.get('confirmPassword').dirty) {
            const confirmPassword = abstract.get('confirmPassword').value;

            if (password !== confirmPassword) {
                abstract.get('confirmPassword').setErrors({ MatchPassword: true });
            } else {
                return null;
            }
        }
    }

    static CustomerMatchPassword(abstract: AbstractControl): any {
        const password = abstract.get('password').value;
        if (abstract.get('confirm_password').touched || abstract.get('confirm_password').dirty) {
            const confirmPassword = abstract.get('confirm_password').value;

            if (password !== confirmPassword) {
                abstract.get('confirm_password').setErrors({ MatchPassword: true });
            } else {
                return null;
            }
        }
    }
}
