<#-- RNDG Email: category-level update -->
<#assign isEn = (locale == "en")>
<!DOCTYPE html>
<html lang="${locale}">
<head><meta charset="UTF-8"><title>${isEn?then("RNDG Category Updates", "Atualizações na categoria RNDG")}</title></head>
<body style="font-family:Arial,sans-serif;color:#333;max-width:600px;margin:0 auto;padding:20px">
  <h2 style="color:#1a5276">${isEn?then("RNDG — Category Updates", "RNDG — Atualizações por Categoria")}</h2>
  <p>
    ${isEn?then("This is an automated notification for your alert", "Esta é uma notificação automática do seu alerta")}
    <strong>&laquo;${alertName}&raquo;</strong>.
  </p>
  <p>
    ${isEn?then("There are new records or updates in the category", "Existem novos registos ou atualizações na categoria")}
    <strong>${categoryLabel}</strong>
    ${isEn?then("of the RNDG catalog.", "do catálogo RNDG.")}
  </p>
  <p style="margin-top:20px">
    <a href="${catalogUrl}" style="background:#1a5276;color:#fff;padding:10px 20px;text-decoration:none;border-radius:4px">
      ${isEn?then("Browse SNIG catalog", "Aceder ao catálogo SNIG")}
    </a>
  </p>
  <hr style="border:none;border-top:1px solid #ddd;margin-top:30px"/>
  <p style="font-size:11px;color:#999">${isEn?then("Automated notification from PoInT / SNIG.", "Notificação automática do PoInT / SNIG.")}</p>
</body>
</html>

