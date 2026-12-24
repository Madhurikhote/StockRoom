import { Request, Response, NextFunction } from 'express';

export interface TenantRequest extends Request {
  companyId?: string;
}

const DEFAULT_COMPANY_ID = process.env.DEFAULT_COMPANY_ID ?? 'default-company';

export function resolveCompanyId(req: Request): string {
  const headerCompany = req.header('x-company-id');
  const queryCompany =
    typeof req.query?.companyId === 'string'
      ? req.query.companyId
      : typeof req.query?.company_id === 'string'
        ? req.query.company_id
        : undefined;
  const bodyCompany =
    typeof req.body?.companyId === 'string'
      ? req.body.companyId
      : typeof req.body?.company_id === 'string'
        ? req.body.company_id
        : undefined;

  const resolved = (headerCompany || queryCompany || bodyCompany || DEFAULT_COMPANY_ID).trim();
  return resolved || DEFAULT_COMPANY_ID;
}

export function enforceTenantScope(req: TenantRequest, res: Response, next: NextFunction) {
  const headerCompany = req.header('x-company-id')?.trim();
  const requestedCompany = (
    (typeof req.query?.companyId === 'string' ? req.query.companyId : undefined) ??
    (typeof req.query?.company_id === 'string' ? req.query.company_id : undefined) ??
    (typeof req.body?.companyId === 'string' ? req.body.companyId : undefined) ??
    (typeof req.body?.company_id === 'string' ? req.body.company_id : undefined) ??
    ''
  ).trim();

  if (headerCompany && requestedCompany && headerCompany !== requestedCompany) {
    return res.status(403).json({
      message: 'Cross-company access denied',
      companyId: headerCompany,
    });
  }

  req.companyId = resolveCompanyId(req);
  return next();
}
