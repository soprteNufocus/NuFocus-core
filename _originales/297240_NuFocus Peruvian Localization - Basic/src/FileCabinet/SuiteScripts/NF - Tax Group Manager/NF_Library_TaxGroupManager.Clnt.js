/**
 * @NApiVersion 2.1
 * @version 05/10/2023 [Richard Galvez]
 * Now the module update the Field and Field Label with the value of the tax group
 * 
 */

define([
  'N',
  './lib/NF_Library_TaxGroup',
  './lib/NF_Library_TransactionManager'
],

  function (
    N,
    TaxGroup,
    TransactionManager
  ) {


    const { log, record, search, runtime, url } = N;

    const TRANSACTION_TAXCODE_FIELD = 'custcol_ns_ln_impuesto_st';
    const TRANSACTION_TAXCODE_FIELD_LBL = 'custcol_ns_ln_impuesto_st_lb';

    var isLoadedLine = false;

    function suiteletGetTaxCodes(item, subsidiary, transactionType) {

      let suiteletContext = {
        scriptId: 'customscript_nf_suitelet_taxgroup_mg',
        deploymentId: 'customdeploy_nf_suitelet_taxgroup_mg'
      }

      let path = url.resolveScript({
        deploymentId: suiteletContext.deploymentId,
        scriptId: suiteletContext.scriptId
      })

      console.log({ item, subsidiary, transactionType });

      let request = new XMLHttpRequest();
      request.open('POST', path, false);
      request.send(JSON.stringify({
        item: item,
        subsidiary: subsidiary,
        transactionType: transactionType
      }));

      let responseData = JSON.parse(request.response);

      console.log('request', responseData);

      if (responseData.status) {
        return responseData.data;
      } else {
        throw responseData;
      }
    }


    function updateItemLine(context) {

      try {

        let fieldId = context.fieldId;
        let sublistId = context.sublistId;

        if (sublistId == 'item') {

          if (fieldId == 'item') {

            let currentRecord = context.currentRecord;

            let currentItem = currentRecord.getCurrentSublistValue('item', 'item');

            let subsidiary = currentRecord.getValue('subsidiary');

            if (!subsidiary) return;

            if (!currentItem) {
              currentRecord.setCurrentSublistValue({
                sublistId: 'item',
                fieldId: TRANSACTION_TAXCODE_FIELD,
                value: ''
              })
              return;
            }

            let transactionType = TransactionManager.get(currentRecord.type);

            if (!transactionType) {
              console.log('TaxGroupClient.exception', 'The transaction was not defined for this flow');
              return;
            };

            let taxCodesConfiguration = suiteletGetTaxCodes(currentItem, subsidiary, transactionType);

            if (!taxCodesConfiguration.isEnabled) {
              console.log('The Feature Tax Group is disabled');
              return;
            }

            let taxCode = transactionType == 'sales' ? taxCodesConfiguration.taxCodes.sales :
              taxCodesConfiguration.taxCodes.purchase;

            let taxCodeLine = currentRecord.getCurrentSublistValue('item', TRANSACTION_TAXCODE_FIELD);

            if (!taxCodeLine) {
              currentRecord.setCurrentSublistValue({
                sublistId: 'item',
                fieldId: TRANSACTION_TAXCODE_FIELD,
                value: taxCode
              })

              if (taxCode) {
                currentRecord.setCurrentSublistValue({
                  sublistId: 'item',
                  fieldId: TRANSACTION_TAXCODE_FIELD_LBL,
                  value: taxCodesConfiguration.taxCodesInf[taxCode].label
                })
              }
            }

          }

        }
      } catch (err) {
        alert('(TaxGroup) An Error Ocurred, Check the console.log');
        console.error(err);
      }

    }

    function onLoadPage(context) {
      try {

        if (context.mode == 'edit') return;

        let currentRecord = context.currentRecord;

        let transactionType = TransactionManager.get(currentRecord.type);

        let subsidiary = currentRecord.getValue('subsidiary');

        if (!subsidiary) return;

        if (!transactionType) {
          console.log('TaxGroupClient.exception', 'The transaction was not defined for this flow');
          return;
        };

        let arrayItems = [];

        let itemCount = currentRecord.getLineCount('item');

        if (itemCount <= 0) return;

        for (var i = 0; i < itemCount; i++) {
          let item = currentRecord.getSublistValue('item', 'item', i);
          arrayItems.push(item);
        }

        let taxCodeConfiguration = suiteletGetTaxCodes(arrayItems, subsidiary, transactionType);

        console.log(taxCodeConfiguration);

        if (!taxCodeConfiguration.isEnabled) {
          console.log('The Feature Tax Group is disabled');
          return;
        }

        setTimeout(() => {
          for (var i = 0; i < itemCount; i++) {
            let item = currentRecord.getSublistValue('item', 'item', i);
            let currentTaxCode = currentRecord.getSublistValue('item', TRANSACTION_TAXCODE_FIELD, i);
            console.log('line', i);
            if (!currentTaxCode) {

              let taxCode = taxCodeConfiguration.taxCodes[item];

              if (taxCode) {
                taxCode = transactionType == 'sales' ? taxCode.sales : taxCode.purchase;
                if (taxCode) {
                  currentRecord.selectLine('item', i)
                  currentRecord.setCurrentSublistValue({
                    sublistId: 'item',
                    fieldId: TRANSACTION_TAXCODE_FIELD,
                    value: taxCode,
                  });
                  currentRecord.commitLine('item');
                }
              }

            }
          }
        }, 100);
      } catch (err) {
        alert('(TaxGroup) An Error Ocurred, Check the console.log');
        console.error(err)
      }
    }


    return {
      onLoadPage,
      updateItemLine
    }


  });
