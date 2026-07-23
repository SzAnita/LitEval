import re
from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _

class ComplexityPasswordValidator:
    ALLOWED_SPECIAL_CHARS = r"!@#$%^&*()_+-=[]{};:,.<>?/|"

    def __init__(self, allowed_special_chars=None):
        if allowed_special_chars is not None:
            self.allowed_special_chars = allowed_special_chars
        else:
            self.allowed_special_chars = self.ALLOWED_SPECIAL_CHARS

    def validate(self, password, user=None):
        # At least 1 uppercase letter
        if not re.search(r'[A-Z]', password):
            raise ValidationError(
                _("Password must contain at least 1 uppercase letter."),
                code='password_no_upper',
            )
        # At least 1 lowercase letter
        if not re.search(r'[a-z]', password):
            raise ValidationError(
                _("Password must contain at least 1 lowercase letter."),
                code='password_no_lower',
            )

        # At least 1 number
        if not re.search(r'\d', password):
            raise ValidationError(
                _("Password must contain at least 1 number."),
                code='password_no_number',
            )

        # At least 1 special character from the chosen subset
        pattern = f"[{re.escape(self.allowed_special_chars)}]"
        if not re.search(pattern, password):
            raise ValidationError(
                _("Password must contain at least 1 special character from: ! @ # $ % ^ & * ( ) _ + - = [ ] { } ; : , . < > ? / |"),
                code='password_no_symbol',
            )

    def get_help_text(self):
        return _(
            "Your password must contain at least 1 uppercase letter, 1 lowercase letter, "
            "1 number, and at least 1 special character (!@#$%^&*()_+-=[]{};:,.<>?/|)."
        )