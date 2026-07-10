<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=!messagesPerField.existsError('totp','userLabel'); section>

    <#if section = "form">
        <h1 id="kc-page-title">${msg("loginTotpTitle")}</h1>
        <p class="instruction">${msg("loginTotpIntro")}</p>

        <ol class="kc-totp-steps">
            <li>${msg("loginTotpStep1")}</li>
            <li>${msg("loginTotpStep2")}</li>
            <li>${msg("loginTotpStep3")}</li>
        </ol>

        <form id="kc-totp-settings-form" class="${properties.kcFormClass!}" action="${url.loginAction}" method="post">

            <#if mode?? && mode = "manual">
                <div class="kc-totp-manual-section">
                    <p class="kc-totp-manual-label">${msg("loginTotpManual")}</p>
                    <div class="kc-totp-manual-code">${totp.totpSecretEncoded}</div>
                </div>
            <#else>
                <div class="kc-totp-qr-container">
                    <img src="data:image/png;base64, ${totp.totpSecretQrCode}" alt="${msg("loginTotpScanQr")}" class="kc-totp-qr" />
                </div>
            </#if>

            <#if totp.supportedApplications?has_content>
                <p class="kc-totp-apps-label">${msg("loginTotpSupportedApps")}</p>
                <ul class="kc-totp-apps">
                    <#list totp.supportedApplications as app>
                        <li>${msg(app)?no_esc}</li>
                    </#list>
                </ul>
            </#if>

            <div class="${properties.kcFormGroupClass!}">
                <label for="totp" class="${properties.kcLabelClass!}">${msg("authenticatorCode")}</label>
                <input tabindex="1" id="totp" class="${properties.kcInputClass!}" name="totp" type="text" autocomplete="one-time-code"
                       autofocus inputmode="numeric" pattern="[0-9]*" maxlength="12"
                       aria-invalid="<#if messagesPerField.existsError('totp')>true</#if>" />
                <#if messagesPerField.existsError('totp')>
                    <span id="input-error-totp" class="${properties.kcInputErrorMessageClass!}" aria-live="polite">
                        ${kcSanitize(messagesPerField.getFirstError('totp'))?no_esc}
                    </span>
                </#if>
                <input type="hidden" id="totpSecret" name="totpSecret" value="${totp.totpSecret}" />
                <#if mode??><input type="hidden" id="mode" name="mode" value="${mode}"/></#if>
            </div>

            <div class="${properties.kcFormGroupClass!}">
                <label for="userLabel" class="${properties.kcLabelClass!}">${msg("totpDeviceName")}</label>
                <input tabindex="2" id="userLabel" class="${properties.kcInputClass!}" name="userLabel" type="text"
                       autocomplete="off"
                       aria-invalid="<#if messagesPerField.existsError('userLabel')>true</#if>" />
                <#if messagesPerField.existsError('userLabel')>
                    <span id="input-error-userLabel" class="${properties.kcInputErrorMessageClass!}" aria-live="polite">
                        ${kcSanitize(messagesPerField.getFirstError('userLabel'))?no_esc}
                    </span>
                </#if>
            </div>

            <div id="kc-form-buttons" class="${properties.kcFormGroupClass!}">
                <input tabindex="3" class="${properties.kcButtonClass!} ${properties.kcButtonPrimaryClass!} ${properties.kcButtonBlockClass!} ${properties.kcButtonLargeClass!}" name="submit" type="submit" value="${msg("doSubmit")}" />
            </div>

        </form>
    </#if>

</@layout.registrationLayout>
