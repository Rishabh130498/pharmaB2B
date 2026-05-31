import axios from 'axios';

export interface GstVerificationResult {
  valid: boolean;
  legalName: string;
  address: string;
  status: string;
  taxpayerType: string;
}

/**
 * Verify GSTIN status and scheme type using MasterGST search API
 */
export async function verifyGstin(gstin: string): Promise<GstVerificationResult> {
  const apiKey = process.env.MASTERGST_API_KEY;
  const clientId = process.env.MASTERGST_CLIENT_ID;

  // Development mock fallback
  const isMock =
    !apiKey ||
    !clientId ||
    apiKey === 'your-mastergst-api-key' ||
    clientId === 'your-mastergst-client-id';

  if (isMock) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEVELOPMENT] Mocking GSTIN verification for: ${gstin}`);
      return {
        valid: true,
        legalName: 'Mock Udaipur Chemist & Druggist Association',
        address: '14, Shastri Circle, Udaipur, Rajasthan - 313001',
        status: 'Active',
        taxpayerType: 'Regular',
      };
    }
  }

  try {
    const response = await axios.get(`https://api.mastergst.com/public/search?gstin=${gstin}`, {
      headers: {
        apiKey: apiKey!,
        client_id: clientId!,
        'Content-Type': 'application/json',
        accept: 'application/json',
      },
    });

    const body = response.data;

    if (!body || body.error === true || !body.data) {
      const errMsg = body?.message || 'GSTIN details not found or invalid response';
      throw new Error(errMsg);
    }

    const { lgnm, sts, dty, pradr, adadr } = body.data;

    // Validation checks: must be Active status and Regular registration scheme
    const status = sts || '';
    const taxpayerType = dty || '';

    const isActive = status.toLowerCase() === 'active';
    const isRegular = taxpayerType.toLowerCase() === 'regular';

    if (!isActive || !isRegular) {
      throw new Error(
        `GSTIN is not eligible. Status: ${status} (expected Active), Type: ${taxpayerType} (expected Regular)`
      );
    }

    // Format address from principal or additional address records
    let formattedAddress = '';
    if (pradr && pradr.addr) {
      const a = pradr.addr;
      formattedAddress = `${a.bnm || ''} ${a.loc || ''} ${a.st || ''} ${a.pncd || ''}`.trim().replace(/\s+/g, ' ');
    } else if (adadr && adadr.length > 0) {
      const a = adadr[0].addr || adadr[0];
      formattedAddress = `${a.bnm || ''} ${a.loc || ''} ${a.st || ''} ${a.pncd || ''}`.trim().replace(/\s+/g, ' ');
    }

    if (!formattedAddress) {
      formattedAddress = 'Udaipur, Rajasthan';
    }

    return {
      valid: true,
      legalName: lgnm || 'Verified GST Taxpayer',
      address: formattedAddress,
      status,
      taxpayerType,
    };
  } catch (error: any) {
    console.error('MasterGST API Error:', error.message);
    const gstError: any = new Error(error.message || 'GST verification request failed');
    gstError.code = 'GST_VERIFICATION_FAILED';
    gstError.status = 400;
    throw gstError;
  }
}
