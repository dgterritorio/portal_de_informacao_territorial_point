# PoInT Keycloak Custom Theme

This is a custom Keycloak theme for the PoInT (Portal de Informação Territorial) application that matches the point-web UI design based on the Ágora Design System.

## 🎨 Design System

The theme follows the **Ágora Design System** used by Portuguese government websites:

- **Primary Color**: `#0073e6` (Ágora blue)
- **Font Family**: Roboto (loaded from Google Fonts)
- **Font Weights**: 300, 400, 500, 700, 900
- **Design Principles**: Clean, modern, accessible

## 📁 Theme Structure

```
point/
├── login/                          # Login theme
│   ├── theme.properties           # Theme configuration
│   ├── template.ftl               # Base template with PoInT header
│   ├── login.ftl                  # Login page template
│   ├── login-config-totp.ftl      # TOTP setup page (QR code + verification)
│   ├── login-otp.ftl              # TOTP code entry page (during login)
│   ├── messages/                  # Translations
│   │   ├── messages_en.properties # English translations
│   │   └── messages_pt.properties # Portuguese translations
│   └── resources/                 # Static resources
│       ├── css/
│       │   └── point.css          # Custom CSS matching Ágora Design System
│       └── img/
│           └── logo.png           # PoInT logo
└── README.md                      # This file
```

## 🎯 Features

### Visual Design
- **Header**: White header with PoInT logo and "República Portuguesa" text
- **Login Card**: Clean white card with rounded corners and shadow
- **Color Palette**: Full Ágora color palette (primary and secondary colors)
- **Typography**: Roboto font family matching point-web
- **Responsive**: Mobile-friendly design

### Localization
- **Default Language**: Portuguese (pt)
- **Supported Languages**: Portuguese (pt), English (en)
- **Custom Messages**: All login page text translated to Portuguese

### Accessibility
- **WCAG 2.1 Compliance**: Following Ágora Design System accessibility standards
- **Keyboard Navigation**: Full keyboard support
- **Screen Reader Support**: Proper ARIA labels
- **Color Contrast**: High contrast ratios for readability

### TOTP / Two-Factor Authentication

The theme includes custom TOTP (Time-based One-Time Password) templates for the **point-backoffice** realm, where 2FA is **mandatory** for all admin users.

**TOTP Setup Page** ([`login-config-totp.ftl`](login/login-config-totp.ftl)):

- Displayed when a user first logs in (the `CONFIGURE_TOTP` required action is set as a mandatory `defaultAction`)
- Shows a QR code for scanning with authenticator apps (Google Authenticator, Microsoft Authenticator, FreeOTP, Authy)
- Provides a manual entry secret key with step-by-step instructions
- Includes a verification input for the 6-digit code
- Allows the user to assign a device name (e.g., "iPhone Work") for easy identification
- Inline field-level error handling for `totp` and `userLabel` fields via `messagesPerField`

**TOTP Login Page** ([`login-otp.ftl`](login/login-otp.ftl)):

- Displayed on every subsequent login after TOTP is configured
- Single 6-digit code input with centered, spaced-out styling
- Device selection dropdown when multiple authenticators are registered
- Inline field-level error handling for the `otp` field via `messagesPerField`

**OTP Policy** (configured via [`setup-keycloak.sh`](../../scripts/setup-keycloak.sh)):

| Setting | Value |
|---|---|
| Type | TOTP |
| Algorithm | HmacSHA1 |
| Digits | 6 |
| Period | 30 seconds |
| Look-ahead window | 1 |

**TOTP Message Keys** (added to both [`messages_en.properties`](login/messages/messages_en.properties) and [`messages_pt.properties`](login/messages/messages_pt.properties)):

| Key | Purpose |
|---|---|
| `loginTotpTitle` | Setup page heading |
| `loginTotpIntro` | Setup page introduction text |
| `loginTotpStep1` / `loginTotpStep2` / `loginTotpStep3` | Manual entry instructions |
| `loginTotpScanQr` | QR code section label |
| `loginTotpManual` | Manual entry section label |
| `loginTotpSupportedApps` | Supported apps list heading |
| `authenticatorCode` | Verification code input label |
| `totpDeviceName` | Device name input label |
| `loginOtpTitle` | Login page heading |
| `loginOtpSubtitle` | Login page subtitle |
| `loginOtpCode` | OTP code input label |
| `loginOtpDevice` | Device selector label |
| `invalidTotpMessage` | Error: invalid TOTP code |
| `missingTotpMessage` | Error: TOTP code required |

**TOTP CSS Classes** (in [`point.css`](login/resources/css/point.css)):

| Class | Purpose |
|---|---|
| `.kc-totp-steps` | Ordered list for manual entry instructions |
| `.kc-totp-qr-container` | Flex container for QR code |
| `.kc-totp-qr` | QR code image sizing |
| `.kc-totp-manual-section` | Manual key entry block |
| `.kc-totp-manual-label` | Label above the secret key |
| `.kc-totp-manual-code` | Monospace, selectable secret key |
| `.kc-totp-apps-label` | "Supported apps" heading |
| `.kc-totp-apps` | App badge list |

## 🚀 Usage

### Applying the Theme

The theme is automatically applied to the `point` realm through the realm configuration:

```json
{
  "realm": "point",
  "loginTheme": "point",
  "accountTheme": "point",
  "internationalizationEnabled": true,
  "supportedLocales": ["pt", "en"],
  "defaultLocale": "pt"
}
```

### Testing the Theme

1. **Start Keycloak**:
   ```bash
   docker compose -f docker-compose.services.yml up -d keycloak
   ```

2. **Import the realm** (includes theme configuration):
   ```bash
   bash scripts/import-keycloak-realm.sh
   ```

3. **Access the login page**:
   - Backoffice: http://localhost:3001 (redirects to Keycloak)
   - Direct: http://localhost:8180/realms/point/account

4. **Verify the theme**:
   - Check that the PoInT logo appears in the header
   - Verify the Ágora blue color scheme
   - Confirm Portuguese language is default
   - Test responsive design on mobile

## 🛠️ Customization

### Modifying Colors

Edit `resources/css/point.css` and update the CSS variables:

```css
:root {
  --primary-500: #0073e6;  /* Main Ágora blue */
  --primary-600: #005bb3;  /* Darker blue for hover */
  /* ... other colors ... */
}
```

### Changing the Logo

Replace `resources/img/logo.png` with your custom logo. The logo should be:
- **Format**: PNG with transparency
- **Dimensions**: Height ~48px (width auto)
- **Aspect Ratio**: Maintain original aspect ratio

### Adding Translations

Create a new messages file for your language:

```bash
# Example: Spanish translations
touch messages/messages_es.properties
```

Then add translations:
```properties
loginAccountTitle=Iniciar sesión en PoInT
username=Nombre de usuario
password=Contraseña
# ... more translations ...
```

Update the realm configuration to include the new locale:
```json
{
  "supportedLocales": ["pt", "en", "es"]
}
```

### Modifying Templates

The theme uses FreeMarker templates (`.ftl` files):

- **template.ftl**: Base template with header and layout
- **login.ftl**: Login form template
- **login-config-totp.ftl**: TOTP setup page (QR code, manual entry, verification)
- **login-otp.ftl**: TOTP code entry page during login

To customize, edit these files following the [Keycloak Theme Documentation](https://www.keycloak.org/docs/latest/server_development/#_themes).

## 📦 Deployment

The theme is deployed via Docker volume mount in `docker-compose.services.yml`:

```yaml
keycloak:
  volumes:
    - ./point-infra/keycloak/themes/point:/opt/keycloak/themes/point:ro
```

**Note**: The `:ro` flag makes the mount read-only for security.

## 🔄 Updates

After making changes to the theme:

1. **Restart Keycloak** to reload the theme:
   ```bash
   docker compose -f docker-compose.services.yml restart keycloak
   ```

2. **Clear browser cache** to see CSS changes:
   - Chrome/Edge: Ctrl+Shift+R (Cmd+Shift+R on Mac)
   - Firefox: Ctrl+F5 (Cmd+Shift+R on Mac)

3. **Verify changes** by accessing the login page

## 📚 Resources

- **Ágora Design System**: [Ágora on ZeroHeight](https://zeroheight.com/1be481dc2/p/460dbe-paginas-de-conteudos-generica/b/24ffcf)
- **Keycloak Themes**: [Official Documentation](https://www.keycloak.org/docs/latest/server_development/#_themes)
- **FreeMarker**: [Template Language Reference](https://freemarker.apache.org/docs/)
- **Roboto Font**: [Google Fonts](https://fonts.google.com/specimen/Roboto)

## 🐛 Troubleshooting

### Theme not appearing

1. Check if the theme is mounted:
   ```bash
   docker exec point-keycloak ls -la /opt/keycloak/themes/point
   ```

2. Verify realm configuration:
   ```bash
   # Check if loginTheme is set to "point"
   curl -s http://localhost:8180/admin/realms/point | jq '.loginTheme'
   ```

3. Check Keycloak logs:
   ```bash
   docker compose -f docker-compose.services.yml logs keycloak --tail=50
   ```

### CSS not loading

1. Clear browser cache (Ctrl+Shift+R)
2. Check browser console for 404 errors
3. Verify CSS file exists in container:
   ```bash
   docker exec point-keycloak cat /opt/keycloak/themes/point/login/resources/css/point.css
   ```

### Logo not displaying

1. Verify logo file exists:
   ```bash
   docker exec point-keycloak ls -la /opt/keycloak/themes/point/login/resources/img/
   ```

2. Check image path in `template.ftl`:
   ```ftl
   <img src="${url.resourcesPath}/img/logo.png" ... />
   ```

## 📝 License

This theme is part of the PoInT project and follows the same license as the main project.

## 👥 Credits

- **Design System**: Ágora Design System by AMA (Agência para a Modernização Administrativa)
- **Font**: Roboto by Google Fonts
- **Theme Framework**: Keycloak

