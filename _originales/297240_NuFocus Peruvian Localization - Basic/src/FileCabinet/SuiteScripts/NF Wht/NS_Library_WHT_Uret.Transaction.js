/**
 * @NApiVersion 2.1
 * @NModuleScope Public
 */

define([
  'N',
  './classes/NS_Library_WHT'
],

  function (
    N,
    WhtManager
  ) {

    const log = N.log;
    const runtime = N.runtime;
    const config = N.config;
    const search = N.search;

    const TRANSACTION_RECORD = {
      fields: {
        'concept': 'custbody_ns_concept_detracc',
        'docType': 'custbody_ns_document_type',
        'conceptStore': 'custbody_ns_concept_detracc_store'
      },
      columns: {
        'applyLine': 'custcol_nf_apply_ret_det',
        'isWhtLine': 'custcol_ns_is_det_ret_line',
        'round': 'custcol_ns_round_det_ret',
        'concept': 'custcol_ns_concep_detra',
        'docType': 'custcol_ns_document_type',
        'refDate': 'custcol_ns_doc_ref_date',
        'numberRef': 'custcol_ns_num_doc_ref',
        'serieRef': 'custcol_ns_doc_serie_ref',
        'type': 'custcol_ns_ln_tipo_det_ret',
        'detDate': 'custcol_ns_detraccion_date',
        'detNumber': 'custcol_ns_detraccion_number'
      }
    }

    const FEATURE_RECORD = {
      type: 'customrecord_ns_features',
      fields: {
        'subsidiary': 'custrecord_ns_feature_subsidiary'
      }
    }


    const FACTURA = [2,4,9];

    const RECIBO_HONORARIO = [3]

    function isSuiteTaxAccount() {
      return runtime.isFeatureInEffect('tax_overhauling');
    }

    function isOneWorld() {
      return runtime.isFeatureInEffect('subsidiaries');
    }

    function isFeatureEnabled(transaction) {

      let subsidiary = 1;

      if (isOneWorld())
        subsidiary = transaction.getValue('subsidiary');

      log.debug('features', subsidiary);

      let features = search.create({
        type: FEATURE_RECORD.type,
        columns: ['internalid'],
        filters: [
          ['internalid', 'anyof', 11],
          'AND',
          [FEATURE_RECORD.fields.subsidiary, 'anyof', subsidiary]
        ]
      }).run().getRange(0, 10);


      return features.length > 0;
    }

    function getCountry(transaction) {
      let country = null;

      if (!isOneWorld()) {
        var company = config.load({
          type: config.Type.COMPANY_INFORMATION
        });
        country = company.getValue('country');
      } else {
        let subsidiary = transaction.getValue('subsidiary');
        subsidiary = search.lookupFields({
          type: 'subsidiary',
          id: subsidiary,
          columns: ['country']
        })
        country = subsidiary['country'][0].value;
      }
      return country;
    }

    function getUndefTaxCode(country) {

      var taxCode = null;
      search.create({
        type: 'salestaxitem',
        columns: ['internalid'],
        filters: [
          ['name', 'contains', 'UNDEF'],
          'AND',
          ["country", "anyof", country]
        ]
      }).run().each(function (line) {
        taxCode = line.getValue('internalid');
        return false;
      });
      return taxCode;

    }

    function removeWhtLine(transaction, sublist, field) {

      let number = transaction.findSublistLineWithValue({
        sublistId: sublist,
        fieldId: field,
        value: 'T'
      });
      log.debug('number Line', number)
      if (Number(number) > -1)
        transaction.removeLine(sublist, number);
    }


    function purchase_wht_flow(transaction) {

      try {


        if (!isFeatureEnabled(transaction))
          return

        removeWhtLine(transaction, 'item', TRANSACTION_RECORD.columns.isWhtLine);
        removeWhtLine(transaction, 'expense', TRANSACTION_RECORD.columns.isWhtLine);

        let conceptWht = transaction.getValue(TRANSACTION_RECORD.fields.concept);

        if (!conceptWht) {
          log.debug('Purchase.Wht.Flow', 'The Concept was not selected');
          return;
        }

        let country = getCountry(transaction);

        let whtContext = WhtManager.load(conceptWht);

        if (whtContext.is('NONE')) {
          log.debug('Purchase.Wht.Flow', 'The Concept Type is None');
          return;
        }

        // The Transaction has Detraction
        if (whtContext.is('DET')) {
          let doc = Number(transaction.getValue(TRANSACTION_RECORD.fields.docType));

          if (FACTURA.indexOf(doc) == -1) {
            log.debug('Purchase.Wht.Flow', 'The Detraction only generated when the legal document type is "FACTURA"');
            return;
          }
        }

        if (whtContext.is('RET_4TA')) {
          let doc = Number(transaction.getValue(TRANSACTION_RECORD.fields.docType));
          if (RECIBO_HONORARIO.indexOf(doc) == -1) {
            log.debug('Purchase.Wht.Flow', 'The "Retencion de 4ta" only generated when the legal document type is "RECIBO POR HONORARIO"');
            return;
          }
        }

        let itemLines = transaction.getLineCount('item');
        let itemAmount = 0;
        for (var i = 0; i < itemLines; i++) {
          let isMarked = transaction.getSublistValue('item', TRANSACTION_RECORD.columns.applyLine, i);
          if (isMarked == true || isMarked == 'T') {
            itemAmount += Number(transaction.getSublistValue('item', 'grossamt', i));
          }
        }

        let expenseLines = transaction.getLineCount('expense');
        let expenseAmount = 0;
        for (var i = 0; i < expenseLines; i++) {
          let isMarked = transaction.getSublistValue('expense', TRANSACTION_RECORD.columns.applyLine, i);
          if (isMarked == true || isMarked == 'T') {
            expenseAmount += Number(transaction.getSublistValue('expense', 'grossamt', i));
          }
        }

        let affectedAmount = itemAmount + expenseAmount;

        let rate = 1;

        rate = Number(transaction.getValue('exchangerate'));

        affectedAmount = Number(affectedAmount) * Number(rate);

        affectedAmount = Math.round(affectedAmount * 100) / 100;

        let lineContext = whtContext.calculate(affectedAmount);

        log.debug('LineContext', lineContext);

        if (lineContext.calculateAmount == 0)
          return;

        if (itemLines > 0) {
          let position = itemLines;
          transaction.insertLine('item', position);
          transaction.setSublistValue('item', 'item', position, lineContext.item);
          transaction.setSublistValue('item', 'description', position, 'Det/Ret Calculated');
          transaction.setSublistValue('item', 'rate', position, (-1 * lineContext.calculateAmount / rate).toFixed(2));

          if (!isSuiteTaxAccount())
            transaction.setSublistValue('item', 'taxcode', position, getUndefTaxCode(country));

          transaction.setSublistValue('item', TRANSACTION_RECORD.columns.round, position, (-1 * lineContext.decimalAmount / rate).toFixed(2));
          transaction.setSublistValue('item', TRANSACTION_RECORD.columns.isWhtLine, position, true);
          transaction.setSublistValue('item', TRANSACTION_RECORD.columns.applyLine, position, false);
          transaction.setSublistValue('item', 'department', position, transaction.getValue('department'));
          transaction.setSublistValue('item', 'class', position, transaction.getValue('class'));
          transaction.setSublistValue('item', 'location', position, transaction.getValue('location'));
        } else {
          let position = expenseLines;
          transaction.insertLine('expense', position);
          transaction.setSublistValue('expense', 'account', position, lineContext.acc);
          transaction.setSublistValue('expense', 'memo', position, 'Det/Ret Calculated');
          transaction.setSublistValue('expense', 'amount', position, (-1 * lineContext.calculateAmount / rate).toFixed(2));

          if (!isSuiteTaxAccount())
            transaction.setSublistValue('expense', 'taxcode', position, getUndefTaxCode(country));

          transaction.setSublistValue('expense', TRANSACTION_RECORD.columns.round, position, (-1 * lineContext.decimalAmount / rate).toFixed(2));
          transaction.setSublistValue('expense', TRANSACTION_RECORD.columns.isWhtLine, position, true)
          transaction.setSublistValue('expense', TRANSACTION_RECORD.columns.applyLine, position, false)
          transaction.setSublistValue('expense', 'department', position, transaction.getValue('department'));
          transaction.setSublistValue('expense', 'class', position, transaction.getValue('class'));
          transaction.setSublistValue('expense', 'location', position, transaction.getValue('location'));
        }

      } catch (err) {
        log.error('Purchase.Wht.Flow', err);
      }

    }

    function expensereport_wht_flow(transaction) {
      try {

        if (!isFeatureEnabled(transaction))
          return

        removeWhtLine(transaction, 'expense', TRANSACTION_RECORD.columns.isWhtLine);

        let rate = Number(transaction.getValue('expensereportexchangerate'));

        let country = getCountry(transaction);

        let taxCode = isSuiteTaxAccount() ? null : getUndefTaxCode(country);

        let currency = transaction.getValue('expensereportcurrency');

        let affectedLines = [];

        let aditionalLines = {};

        let expenseLines = transaction.getLineCount('expense');

        for (var i = 0; i < expenseLines; i++) {
          let isMarked = transaction.getSublistValue('expense', TRANSACTION_RECORD.columns.applyLine, i);
          if (isMarked == true || isMarked == 'T') {
            let amount = Number(transaction.getSublistValue('expense', 'grossamt', i));
            let concept = transaction.getSublistValue('expense', TRANSACTION_RECORD.columns.concept, i);
            let documentType = transaction.getSublistValue('expense', TRANSACTION_RECORD.columns.docType, i);
            let serieRef = transaction.getSublistValue('expense', TRANSACTION_RECORD.columns.serieRef, i);
            let numberRef = transaction.getSublistValue('expense', TRANSACTION_RECORD.columns.numberRef, i);
            let date = transaction.getSublistValue('expense', TRANSACTION_RECORD.columns.detDate, i);
            let number = transaction.getSublistValue('expense', TRANSACTION_RECORD.columns.detNumber, i);

            if (concept) {
              affectedLines.push({
                id: i,
                amount: amount,
                concept: concept,
                document: documentType,
                serie: serieRef,
                number: numberRef,
                date: date,
                number: number
              });
            }
          }
        }

        let concepts = affectedLines.map(node => { return node.concept });

        let wht_map = WhtManager.map(concepts);

        affectedLines.forEach(line => {

          let currentWht = wht_map.get(line.concept);

          if (currentWht.is('DET')) {

            if (FACTURA.indexOf(Number(line.document)) == -1) {
              log.debug('Purchase.Wht.Flow (Line ' + line.id + ')', 'The Detraction only generated when the legal document type is "FACTURA"');
              return;
            }

            if (line.date || line.number) {
              log.debug('Purchase.Wht.Flow (Line ' + line.id + ')', 'The detraction Date or Detraction Number is not empty');
              return;
            }
          }

          if (currentWht.is('RET_4TA')) {

            if (RECIBO_HONORARIO.indexOf(Number(line.document)) == -1) {
              log.debug('Purchase.Wht.Flow (Line ' + line.id + ')', 'The "Retencion de 4ta" only generated when the legal document type is "RECIBO POR HONORARIO"');
              return;
            }
          }

          let affectedAmount = Number(line.amount) * Number(rate);

          log.debug('Affected Line ( ' + line.id + ' )', affectedAmount);

          affectedAmount = Math.round(affectedAmount * 100) / 100;

          let whtDetails = currentWht.calculate(affectedAmount);

          let whtType = currentWht.getType();

          if (!aditionalLines[whtType]) {
            aditionalLines[whtType] = {
              category: whtDetails.category,
              amount: 0,
              decimal: 0
            }
          }
          aditionalLines[whtType].amount += Number(whtDetails.calculateAmount);
          aditionalLines[whtType].decimal += Number(whtDetails.decimalAmount);

        });

        log.debug('Purchase.Wht.Flow (By Type)', aditionalLines);

        let position = expenseLines;

        for (var type in aditionalLines) {

          let currentWhtType = aditionalLines[type];

          transaction.insertLine('expense', position);
          transaction.setSublistValue('expense', 'category', position, currentWhtType.category);
          transaction.setSublistValue('expense', 'memo', position, 'Det/Ret Calculated');
          transaction.setSublistValue('expense', 'currency', position, currency);
          transaction.setSublistValue('expense', 'amount', position, (-1 * currentWhtType.amount / rate).toFixed(2));

          if (!isSuiteTaxAccount())
            transaction.setSublistValue('expense', 'taxcode', position, taxCode);

          transaction.setSublistValue('expense', TRANSACTION_RECORD.columns.round, position, (-1 * currentWhtType.decimal / rate).toFixed(2));
          transaction.setSublistValue('expense', TRANSACTION_RECORD.columns.applyLine, position, false);
          transaction.setSublistValue('expense', 'custcol_ns_is_det_ret_line', position, true);


          position++;
        }

      } catch (err) {
        log.error('Purchase.Wht.Flow', err);
      }
    }

    function hideFields(form) {

      try {
        let arraySublist = ['item', 'expense'];

        arraySublist.forEach(sublist => {
          let sublistContext = form.getSublist(sublist);
          if (sublistContext) {

            let isWhtLineField = sublistContext.getField(TRANSACTION_RECORD.columns.isWhtLine);
            if (isWhtLineField) {
              isWhtLineField.updateDisplayType({ displayType: 'HIDDEN' });
            }
            let roundAmountField = sublistContext.getField(TRANSACTION_RECORD.columns.round);
            if (roundAmountField) {
              roundAmountField.updateDisplayType({ displayType: 'HIDDEN' });
            }
          }
        });
      }
      catch (err) {
        log.error('Hidden Wht Fields Error', err);
      }

    }

    function updateStoreFields(currentRecord) {

      let type = currentRecord.type;

      if (type == 'vendorbill') {

        let value = currentRecord.getValue(TRANSACTION_RECORD.fields.concept);

        currentRecord.setValue(TRANSACTION_RECORD.fields.conceptStore, value);
      }

    }

    return {
      updateStoreFields: updateStoreFields,
      hideFields: hideFields,
      purchase: purchase_wht_flow,
      expense: expensereport_wht_flow
    }

  });
