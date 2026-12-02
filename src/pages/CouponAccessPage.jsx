import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import CouponAdmin from "../components/admin/CouponAdmin";
import CouponApplications from "../components/admin/CouponApplications";

export default function CouponAccessPage() {
  const {pages, permissions} = useOutletContext();
  const [showApplications, setShowApplications] = useState(false);
  const has = code => pages.principal || permissions.includes(code);
  return <div className="rbac-page">
    <nav aria-label="Cupones y canjes">
      <button type="button" aria-pressed={!showApplications} onClick={() => setShowApplications(false)}>Cupones</button>
      <button type="button" aria-pressed={showApplications} onClick={() => setShowApplications(true)}>Canjes</button>
    </nav>
    {showApplications
      ? <CouponApplications canIssueCoupon={has("coupons.issue_certificate")} canIssuePayment={has("payments.issue_certificate")} />
      : <CouponAdmin canManage={has("coupons.manage")} />}
  </div>;
}
