/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */


define([
  './classes/NS_Library_WHT_SETUP',
  './classes/NS_Library_WHT',
  './middleware/NS_Library_ClientOperations',
  './dao/NS_Library_WHT_DAO',
  'N/runtime'
],

  function (
    WhtSetup,
    Wht,
    ClientOperations,
    Dao,
    runtime
  ) {


    var FACTURA = [2,4,9];


    function isFeatureEnabled(context) {

      var status = false;

      var subsidiary = 1;

      if (runtime.isFeatureInEffect('subsidiaries')) {
        subsidiary = context.currentRecord.getValue('subsidiary');
      }

      if (!subsidiary)
        return false;

      var filters = [
        ['internalid', 'anyof', "11"],
        'AND',
        ['custrecord_ns_feature_subsidiary', 'anyof', subsidiary]
      ];

      var features = ClientOperations.search({
        type: 'customrecord_ns_features',
        columns: [{ label: 'id', name: 'internalid' }],
        filters: filters
      })

      status = features.length > 0;

      return status;

    }

    function saveVendorBill(context) {

      if (!isFeatureEnabled(context))
        return true;

      var daoContext = new Dao();

      var conceptType = context.currentRecord.getValue('custbody_ns_tip_det_ret');

      var docType = context.currentRecord.getValue('custbody_ns_document_type');

      if (!conceptType) return true;

      var percent = context.currentRecord.getValue('custbody_ns_perce_detrac');

      percent = percent ? parseInt(percent) : 0;

      if (conceptType == WhtSetup.Type.DET) {

        //if (FACTURA == docType) {
        if (FACTURA.indexOf(docType) == -1){

          if (percent > 0) {
            return confirm(daoContext.get('confirm_detraction'));
          } else {
            return confirm(daoContext.get('no_confirm_detraction'));
          }
        } else {
          return confirm(daoContext.get('no_doc_detraction'));
        }

      }

      if (conceptType == WhtSetup.Type.RET_NO_DOMICILIADO) {

        if (percent > 0) {
          return confirm(daoContext.get('confirm_ret_no_doc'));
        } else {
          return confirm(daoContext.get('no_confirm_ret_no_doc'));
        }
      }

      if (conceptType == WhtSetup.Type.RET_4TA) {

        var amount = Number(context.currentRecord.getValue('total'));
        var rate = Number(context.currentRecord.getValue('exchangerate'));
        amount = amount * rate;

        var minAmount = ClientOperations.search({
          type: WhtSetup.Record.type,
          columns: [{ label: 'min', name: WhtSetup.Record.fields.minAmount }],
          filters: [
            [WhtSetup.Record.fields.type, 'anyof', conceptType]
          ]
        });

        minAmount = Number(minAmount[0].min.value);

        if (percent > 0 && amount < minAmount) {
          return confirm(daoContext.get('have_ren_4ta_less'));
        }

        if (percent == 0 && amount > minAmount) {
          return confirm(daoContext.get('no_have_ren_4ta_greather'));
        }

        return true;
      }

      return true;


    }

    function saveExpenseReport(context) {

      if (!isFeatureEnabled(context))
        return;

      var daoContext = new Dao();

      var expenseLines = context.currentRecord.getLineCount('expense');

      var isWhtEnabled = false;

      for (var i = 0; i < expenseLines; i++) {
        var percentage = context.currentRecord.getSublistValue('expense', 'custcol_ns_ln_percen_detra', i);
        percentage = percentage ? parseInt(percentage) : 0;
        if (percentage > 0) {
          isWhtEnabled = true;
          break;
        }
      }

      if (isWhtEnabled) {
        alert(daoContext.get('expense_have_wht'))
      }

    }

    function pageInit(context) {

      if (context.currentRecord.id) {
        if (isFeatureEnabled(context)) {
          removeLine(context.currentRecord);

          var recalcButton = document.getElementById('recalc');
          if (recalcButton) recalcButton.click();
        }
      }

    }

    function removeLine(currentRecord) {

      var line = currentRecord.findSublistLineWithValue({
        sublistId: 'item',
        fieldId: 'custcol_ns_is_det_ret_line',
        value: 'T'
      });
      if (line > -1)
        currentRecord.removeLine('item', line);

      var lineEx = currentRecord.findSublistLineWithValue({
        sublistId: 'expense',
        fieldId: 'custcol_ns_is_det_ret_line',
        value: 'T'
      });
      if (lineEx > -1) {
        currentRecord.removeLine('expense', lineEx);
        //removeLine(currentRecord);
      }
    }

    function validateField(scriptContext) {

      if (scriptContext.fieldId == 'custbody_ns_concept_detracc') {

        var value = scriptContext.currentRecord.getValue(scriptContext.fieldId);
        scriptContext.currentRecord.setValue({
          fieldId: 'custbody_ns_concept_detracc_store',
          value: value,
          ignoreFieldChange: true,
        });
      }

      if (scriptContext.fieldId == 'custbody_ns_concept_detracc_store') {

        var value = scriptContext.currentRecord.getValue(scriptContext.fieldId);
        scriptContext.currentRecord.setValue({
          fieldId: 'custbody_ns_concept_detracc',
          value: value,
          ignoreFieldChange: false,
        });

      }

      return true;

    }


    return {
      pageInit: pageInit,
      validateField: validateField,
      saveVendorBill: saveVendorBill,
      saveExpenseReport: saveExpenseReport
    }


  });