/**
 * @NApiVersion 2.1
 */
define([
  'N',
  './lib/NF_Library_TaxGroup',
  './lib/NF_Library_TransactionManager',
  './lib/NF_Library_Features'
],

  function (
    N,
    TaxGroup,
    TransactionManager,
    FeatureManager
  ) {


    const { log, record, search, runtime } = N;

    const TRANSACTION_TAXCODE_FIELD = 'custcol_ns_ln_impuesto_st';
    const TRANSACTION_TAXCODE_FIELD_LBL = 'custcol_ns_ln_impuesto_st_lb';


    function executeAndUpdate(context) {

      let { currentRecord, save, mode } = context;

      if (mode == 'delete') return;

      log.debug('TaxGroupManager', '---- Start ----');

      try {

        let subsidiary = currentRecord.getValue('subsidiary');

        if (!subsidiary) return;

        let transactionType = TransactionManager.get(currentRecord.type);

        if (!transactionType) {
          throw 'The Transaction was not defined in the tax group flow';
        }

        let featureIsEnabled = FeatureManager.isTaxGroupFeatureEnabled(subsidiary, transactionType);

        if (!featureIsEnabled) {
          throw 'The Tax Group Feature is disabled';
        }

        let arrayItem = [];

        let itemLength = currentRecord.getLineCount('item');

        for (var i = 0; i < itemLength; i++) {

          let currentItem = null;

          if (currentRecord.isDynamic) {
            currentRecord.selectLine('item', i);
            currentItem = currentRecord.getCurrentSublistValue('item', 'item');
          }
          else {
            currentItem = currentRecord.getSublistValue('item', 'item', i);
          }
          arrayItem.push(currentItem);

        }

        let taxCodes = TaxGroup.getTaxexByItems(arrayItem);

        let taxCodeInf = TaxGroup.getTaxCodeInformation();

        log.debug('TaxGroupManager.TaxCodes', taxCodes);

        for (var i = 0; i < itemLength; i++) {

          if (currentRecord.isDynamic) {
            currentRecord.selectLine('item', i);
            let currentItem = currentRecord.getCurrentSublistValue('item', 'item');

            if (taxCodes[currentItem]) {

              let isEmptyTaxCode = currentRecord.getCurrentSublistValue('item', TRANSACTION_TAXCODE_FIELD)

              if (!isEmptyTaxCode) {

                let taxCode = transactionType == 'sales' ? taxCodes[currentItem].sales : taxCodes[currentItem].purchase;
                currentRecord.setCurrentSublistValue('item', TRANSACTION_TAXCODE_FIELD, taxCode);
                if (taxCode) {
                  currentRecord.setCurrentSublistValue('item', TRANSACTION_TAXCODE_FIELD_LBL, taxCodeInf[taxCode].label);
                }
              }
            }
          }
          else {
            let currentItem = currentRecord.getSublistValue('item', 'item', i);

            if (taxCodes[currentItem]) {

              let isEmptyTaxCode = currentRecord.getSublistValue('item', TRANSACTION_TAXCODE_FIELD, i)

              if (!isEmptyTaxCode) {
                let taxCode = transactionType == 'sales' ? taxCodes[currentItem].sales : taxCodes[currentItem].purchase;
                currentRecord.setSublistValue({ sublistId: 'item', fieldId: TRANSACTION_TAXCODE_FIELD, line: i, value: taxCode });
                if (taxCode) {
                  currentRecord.setSublistValue({ sublistId: 'item', fieldId: TRANSACTION_TAXCODE_FIELD_LBL, line: i, value: taxCodeInf[taxCode].label });
                }
              }
            }
          }

        }

        if (save) {
          currentRecord.save({
            ignoreMandatoryFields: true,
            disableTriggers: true
          })
        }

      } catch (err) {

        log.error('TaxGroupManager.Error', err);
      }

      log.debug('TaxGroupManager', '---- End ----');

    }

    return {
      executeAndUpdate
    }


  });
