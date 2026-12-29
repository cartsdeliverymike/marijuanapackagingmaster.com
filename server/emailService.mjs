import { Resend } from 'resend';
import { getResolvedRuntimeSecrets } from './systemSecrets.mjs';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildInquiryEmail(inquiry) {
  const subject = `[MPM Lead ${inquiry.inquiryCode}] ${inquiry.sku} · ${Number(
    inquiry.quantity || 0
  ).toLocaleString()} units — ${inquiry.companyName || inquiry.contactName}`;

  const roiLine = inquiry.roiSnapshot
    ? `$${Number(inquiry.roiSnapshot.totalAnnualSavingsUsd || 0).toLocaleString()}/yr projected savings (${
        inquiry.roiSnapshot.palletMultiplier
      }x pallet density vs. glass)`
    : 'Not attached';

  const deliverables = [
    inquiry.includeDielineBundle ? 'CAD Dielines (SVG/DXF)' : null,
    inquiry.includeSampleKit ? 'Physical CR & Finish Sample Kit' : null,
  ]
    .filter(Boolean)
    .join(' + ') || 'Quote Review Only';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px;background:#FAFAFA;font-family:Inter,Arial,sans-serif;color:#0B0D0E;">
  <div style="max-width:680px;margin:0 auto;background:#FFFFFF;border:1px solid #DEDAD0;border-radius:14px;overflow:hidden;">
    <div style="background:#0B0D0E;color:#FAFAFA;padding:24px 28px;border-bottom:3px solid #D4AF37;">
      <div style="font-family:'Plus Jakarta Sans',Inter,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:1.2px;color:#D4AF37;text-transform:uppercase;">
        MARIJUANA PACKAGING MASTER · ENGINEERING INQUIRY
      </div>
      <h1 style="margin:8px 0 4px;font-family:'Plus Jakarta Sans',Inter,Arial,sans-serif;font-size:20px;line-height:1.3;letter-spacing:-0.02em;color:#FFFFFF;">
        New Buyer Spec Submission: ${escapeHtml(inquiry.inquiryCode)}
      </h1>
      <p style="margin:0;font-size:13px;color:#D6D3C9;">
        Track: <strong>${inquiry.persona === 'distributor' ? 'Wholesale Distributor' : 'Brand Owner'}</strong>
        &nbsp;·&nbsp; Source: ${escapeHtml(inquiry.source || 'conversion_drawer')}
      </p>
    </div>

    <div style="padding:24px 28px;">
      <div style="margin-bottom:20px;display:flex;gap:8px;flex-wrap:wrap;">
        <span style="display:inline-block;background:#0B0D0E;color:#D4AF37;font-family:Inter,Arial,sans-serif;font-variant-numeric:tabular-nums;font-size:11px;font-weight:700;padding:5px 10px;border-radius:999px;">
          ${escapeHtml(inquiry.sku)}
        </span>
        <span style="display:inline-block;background:${
          inquiry.includeSampleKit ? '#DCFCE7' : '#F3F4F6'
        };color:${
    inquiry.includeSampleKit ? '#166534' : '#374151'
  };font-family:Inter,Arial,sans-serif;font-size:11px;font-weight:700;padding:5px 10px;border-radius:999px;">
          ${inquiry.includeSampleKit ? 'SAMPLE KIT REQUESTED' : 'CAD DIELINE / QUOTE'}
        </span>
        <span style="display:inline-block;background:${
          inquiry.ndaExecuted ? '#E0F2FE' : '#F3F4F6'
        };color:${
    inquiry.ndaExecuted ? '#075985' : '#374151'
  };font-family:Inter,Arial,sans-serif;font-size:11px;font-weight:700;padding:5px 10px;border-radius:999px;">
          ${inquiry.ndaExecuted ? 'MUTUAL NDA EXECUTED' : 'STANDARD INQUIRY'}
        </span>
      </div>

      <h2 style="font-size:13px;font-family:'Plus Jakarta Sans',Inter,Arial,sans-serif;text-transform:uppercase;color:#0B0D0E;margin:0 0 10px;letter-spacing:0.6px;">
        01. Buyer Contact &amp; Destination
      </h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:22px;background:#FAF8F3;border:1px solid #E5E0D5;">
        <tr><td style="padding:9px 12px;border-bottom:1px solid #E5E0D5;width:36%;color:#52605B;">Contact Name</td><td style="padding:9px 12px;border-bottom:1px solid #E5E0D5;font-weight:700;">${escapeHtml(inquiry.contactName)}</td></tr>
        <tr><td style="padding:9px 12px;border-bottom:1px solid #E5E0D5;color:#52605B;">Company / Brand</td><td style="padding:9px 12px;border-bottom:1px solid #E5E0D5;font-weight:700;">${escapeHtml(inquiry.companyName || 'Not provided')}</td></tr>
        <tr><td style="padding:9px 12px;border-bottom:1px solid #E5E0D5;color:#52605B;">Work Email</td><td style="padding:9px 12px;border-bottom:1px solid #E5E0D5;"><a href="mailto:${escapeHtml(inquiry.email)}" style="color:#9A7209;font-weight:700;">${escapeHtml(inquiry.email)}</a></td></tr>
        <tr><td style="padding:9px 12px;border-bottom:1px solid #E5E0D5;color:#52605B;">Phone / WhatsApp</td><td style="padding:9px 12px;border-bottom:1px solid #E5E0D5;font-variant-numeric:tabular-nums;">${escapeHtml(inquiry.phone || 'Not provided')}</td></tr>
        <tr><td style="padding:9px 12px;color:#52605B;">Ship To City / Region</td><td style="padding:9px 12px;">${escapeHtml(inquiry.shippingCity || 'Not provided')}</td></tr>
      </table>

      <h2 style="font-size:13px;font-family:'Plus Jakarta Sans',Inter,Arial,sans-serif;text-transform:uppercase;color:#0B0D0E;margin:0 0 10px;letter-spacing:0.6px;">
        02. CAD Specifications &amp; Commercial Estimate
      </h2>
      <table style="width:100%;border-collapse:collapse;font-family:Inter,Arial,sans-serif;font-variant-numeric:tabular-nums;font-size:12px;margin-bottom:22px;border:1px solid #DEDAD0;">
        <tr style="background:#0B0D0E;color:#FAFAFA;">
          <th style="text-align:left;padding:9px 12px;">Parameter</th>
          <th style="text-align:left;padding:9px 12px;">Buyer Specification</th>
        </tr>
        <tr><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;color:#475569;">Product Line</td><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;font-weight:700;">${escapeHtml(inquiry.productName)} (${escapeHtml(inquiry.sku)})</td></tr>
        <tr><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;color:#475569;">CAD Dimensions</td><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;font-weight:700;">${escapeHtml(inquiry.dimensionsLabel)}</td></tr>
        <tr><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;color:#475569;">Board Stock</td><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;">${escapeHtml(inquiry.boardStock)}</td></tr>
        <tr><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;color:#475569;">Terpene / Finish Spec</td><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;">${escapeHtml(inquiry.barrierType)}</td></tr>
        <tr><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;color:#475569;">Target Volume</td><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;font-weight:700;">${Number(inquiry.quantity || 0).toLocaleString()} units (${escapeHtml(inquiry.tierLabel || 'Standard Tier')})</td></tr>
        <tr><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;color:#475569;">Est. Unit Price / Tooling</td><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;">$${Number(inquiry.estimatedUnitPrice || 0).toFixed(3)}/unit · Tooling: ${Number(inquiry.toolingFee || 0) === 0 ? 'WAIVED ($0)' : `$${inquiry.toolingFee}`}</td></tr>
        <tr><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;color:#475569;">Deliverables</td><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;">${escapeHtml(deliverables)}</td></tr>
        ${
          inquiry.mockup3dSpec || inquiry.artworkImageUrl
            ? `<tr><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;color:#475569;">3D Mockup &amp; Artwork</td><td style="padding:8px 12px;border-bottom:1px solid #EAE6DC;">${escapeHtml(
                inquiry.mockup3dSpec
                  ? `${inquiry.mockup3dSpec.boxType} · Finish: ${inquiry.mockup3dSpec.finish} · Substrate: ${inquiry.mockup3dSpec.baseColor}`
                  : 'Custom Artwork Attached'
              )}${inquiry.artworkFileName ? ` (${escapeHtml(inquiry.artworkFileName)})` : ''}</td></tr>`
            : ''
        }
        <tr><td style="padding:8px 12px;color:#475569;">ROI Model Attached</td><td style="padding:8px 12px;">${escapeHtml(roiLine)}</td></tr>
      </table>

      ${
        inquiry.notes
          ? `<div style="margin-bottom:22px;padding:12px 14px;background:#FAF8F3;border-left:3px solid #D4AF37;font-size:13px;">
               <div style="font-family:Inter,Arial,sans-serif;font-size:11px;font-weight:700;color:#0B0D0E;margin-bottom:4px;">PROJECT NOTES / FINISHES</div>
               <div style="white-space:pre-wrap;color:#334155;">${escapeHtml(inquiry.notes)}</div>
             </div>`
          : ''
      }

      <div style="text-align:center;padding-top:8px;">
        <a href="mailto:${escapeHtml(inquiry.email)}?subject=${encodeURIComponent(
    `Re: ${inquiry.inquiryCode} — ${inquiry.sku} Custom Packaging CAD & Quote`
  )}" style="display:inline-block;background:#0B0D0E;color:#D4AF37;text-decoration:none;font-family:Inter,Arial,sans-serif;font-size:12px;font-weight:700;padding:12px 22px;border-radius:10px;">
          Reply Directly to ${escapeHtml(inquiry.contactName)} &rarr;
        </a>
      </div>
    </div>
  </div>
</body>
</html>`;

  const text = [
    `MARIJUANA PACKAGING MASTER // ENGINEERING INQUIRY (${inquiry.inquiryCode})`,
    `Track: ${inquiry.persona}`,
    `Contact: ${inquiry.contactName} | Company: ${inquiry.companyName || 'N/A'}`,
    `Email: ${inquiry.email} | Phone: ${inquiry.phone || 'N/A'} | Ship To: ${inquiry.shippingCity || 'N/A'}`,
    `Product: ${inquiry.productName} (${inquiry.sku})`,
    `CAD Dimensions: ${inquiry.dimensionsLabel}`,
    `Board / Barrier: ${inquiry.boardStock} / ${inquiry.barrierType}`,
    `Volume: ${Number(inquiry.quantity || 0).toLocaleString()} units @ ~$${Number(
      inquiry.estimatedUnitPrice || 0
    ).toFixed(3)}/unit (Tooling: $${inquiry.toolingFee || 0})`,
    `Deliverables: ${deliverables}`,
    `Mutual NDA: ${inquiry.ndaExecuted ? 'Yes' : 'No'}`,
    `ROI Model: ${roiLine}`,
    inquiry.notes ? `Notes: ${inquiry.notes}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  return { subject, html, text };
}

export async function sendInquiryNotification(inquiry) {
  const cfg = await getResolvedRuntimeSecrets();
  const { subject, html, text } = buildInquiryEmail(inquiry);

  if (!cfg.resendApiKey) {
    return {
      status: 'simulated_local',
      providerId: `local-email-${Date.now()}`,
      error: null,
      previewHtml: html,
      recipient: cfg.inquiryNotifyEmail,
    };
  }

  try {
    const resend = new Resend(cfg.resendApiKey);
    const { data, error } = await resend.emails.send({
      from: cfg.resendFromEmail,
      to: [cfg.inquiryNotifyEmail],
      replyTo: inquiry.email,
      subject,
      html,
      text,
    });

    if (error) {
      return {
        status: 'failed',
        providerId: null,
        error: error.message || 'Resend delivery rejected',
        previewHtml: html,
        recipient: cfg.inquiryNotifyEmail,
      };
    }

    return {
      status: 'sent',
      providerId: data?.id || null,
      error: null,
      previewHtml: html,
      recipient: cfg.inquiryNotifyEmail,
    };
  } catch (err) {
    return {
      status: 'failed',
      providerId: null,
      error: err instanceof Error ? err.message : String(err),
      previewHtml: html,
      recipient: cfg.inquiryNotifyEmail,
    };
  }
}
