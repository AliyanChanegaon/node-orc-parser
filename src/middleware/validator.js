/**
 * Validate request body for patent extraction
 */
export function validateExtractRequest(req, res, next) {
  const { pages } = req.body;
  
  if (!pages) {
    return res.status(400).json({
      success: false,
      error: 'Missing required field: pages'
    });
  }
  
  if (!Array.isArray(pages)) {
    return res.status(400).json({
      success: false,
      error: 'Field "pages" must be an array'
    });
  }
  
  if (pages.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Field "pages" cannot be empty'
    });
  }
  
  // Validate each page
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    
    if (!page.page || typeof page.page !== 'number') {
      return res.status(400).json({
        success: false,
        error: `Invalid page number at index ${i}`
      });
    }
    
    if (!page.text || typeof page.text !== 'string') {
      return res.status(400).json({
        success: false,
        error: `Invalid or missing text at index ${i}`
      });
    }
  }
  
  next();
}
