<#-- RNDG Email: per-record update -->
<#assign isEn = (locale == "en")>
<!DOCTYPE html>
<html lang="${locale}">
<head><meta charset="UTF-8"><title>${isEn?then("RNDG Catalog Update", "Atualização do Catálogo RNDG")}</title></head>
<body style="font-family:Arial,sans-serif;color:#333;max-width:600px;margin:0 auto;padding:20px">
  <h2 style="color:#1a5276">${isEn?then("RNDG Catalog Update", "Atualização do Catálogo RNDG")}</h2>
  <p>
    ${isEn?then("This is an automated notification for your alert", "Esta é uma notificação automática do seu alerta")}
    <strong>&laquo;${alertName}&raquo;</strong>.
  </p>
  <p>${isEn?then("The RNDG catalog has been updated:", "O catálogo RNDG foi atualizado:")}</p>
  <table style="border-collapse:collapse;width:100%">
    <tr>
      <td style="padding:6px 12px;font-weight:bold;width:35%">${isEn?then("Title", "Título")}</td>
      <td style="padding:6px 12px">${title}</td>
    </tr>
    <#if orgName?has_content>
    <tr style="background:#f4f6f7">
      <td style="padding:6px 12px;font-weight:bold">${isEn?then("Organisation", "Organização")}</td>
      <td style="padding:6px 12px">${orgName}</td>
    </tr>
    </#if>
    <tr>
      <td style="padding:6px 12px;font-weight:bold">${isEn?then("Change date", "Data de alteração")}</td>
      <td style="padding:6px 12px">${changeDate}</td>
    </tr>
  </table>
  <#if snigUrl?has_content>
  <p style="margin-top:20px">
    <a href="${snigUrl}" style="background:#1a5276;color:#fff;padding:10px 20px;text-decoration:none;border-radius:4px">
      ${isEn?then("View record in SNIG", "Consultar no SNIG")}
    </a>
  </p>
  </#if>
  <hr style="border:none;border-top:1px solid #ddd;margin-top:30px"/>
  <p style="font-size:11px;color:#999">${isEn?then("Automated notification from PoInT / SNIG.", "Notificação automática do PoInT / SNIG.")}</p>
</body>
</html>

