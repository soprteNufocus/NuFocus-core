/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */
define(['N'],
  function (N) {

    var search = N.search;
    var record = N.record;
    var log = N.log;
    var config = N.config;
    var runtime = N.runtime;


    var WHT_RECORD = {
      type: 'customrecord_4601_witaxtype',
      fields: {
        'name': 'custrecord_4601_wtt_name',
        'salesItem': 'custrecord_4601_wtt_saleitem',
        'salesAcc': 'custrecord_4601_wtt_saleaccount',
        'purchaseItem': 'custrecord_4601_wtt_purcitem',
        'purchaseAcc': 'custrecord_4601_wtt_purcaccount',
      }
    }

    var DETRACTION_CONCEPT_RECORD = {
      type: 'customrecord_ns_detrac_concep',
      fields: {
        'name': 'name',
        'code': 'custrecord_ns_code_detra',
        'percentage': 'custrecord_ns_detrac_percen'
      }
    }

    var TRANSACTION_RECORD = {
      fields: {
        'detractionConcept': 'custbody_ns_concept_detracc',
        'detractionAmount': 'custpage_4601_witaxamount',
        'subsidiary': 'subsidiary',
        'currency': 'currency',
        'exchangerate': 'exchangerate'
      },
      columns: {
        'description': 'description',
        'item': 'item',
        'rate': 'rate',
        'taxcode': 'taxcode',
        'detractionType': 'custcol_4601_witaxline',
        'exDetractionType': 'custcol_4601_witaxline_exp',
        'account': 'account',
        'amount': 'amount',
        'memo': 'memo'
      }
    }


    function isPeruCurrency(currency) {

      var currencyContext = search.lookupFields({
        type: 'currency',
        id: currency,
        columns: ['symbol']
      });

      return currencyContext.symbol == 'PEN'

    }

    function getSubsisidaryOrCompanyCurrency(subsidiary) {

      var currency = -1;

      if (runtime.isFeatureInEffect({ feature: 'subsidiaries' })) {

        currency = search.lookupFields({
          type: 'subsidiary',
          id: subsidiary,
          columns: ['currency']
        });
        currency = currency.currency[0].value;
      } else {

        currency = config.load({
          type: config.Type.COMPANY_INFORMATION
        });
        currency = currency.getValue('basecurrency');
      }
      return currency;
    }


    function getDetractionInf() {
      var response = { item: '', acc: '' };
      search.create({
        type: WHT_RECORD.type,
        columns: [WHT_RECORD.fields.purchaseItem, WHT_RECORD.fields.purchaseAcc],
        filters: [
          [WHT_RECORD.fields.name, 'contains', 'DET']
        ]
      }).run().each(function (line) {
        response.item = line.getValue(WHT_RECORD.fields.purchaseItem);
        response.acc = line.getValue(WHT_RECORD.fields.purchaseAcc);
        return false;
      });
      return response;
    }

    function getUndefTaxCode() {
      var taxCode = null;
      search.create({
        type: 'salestaxitem',
        columns: ['internalid'],
        filters: [
          ['name', 'contains', 'UNDEF'],
          'AND',
          ["country", "anyof", "PE"]
        ]
      }).run().each(function (line) {
        taxCode = line.getValue('internalid');
        return false;
      });
      return taxCode;
    }

    function isDetractionConceptAllowed(concept) {

      var isCorrect = true;

      if (!concept) {
        isCorrect = false;
      } else {
        search.create({
          type: DETRACTION_CONCEPT_RECORD.type,
          columns: [DETRACTION_CONCEPT_RECORD.fields.code],
          filters: [
            ['internalid', 'anyof', concept],
            'AND',
            [DETRACTION_CONCEPT_RECORD.fields.code, 'is', '000']
          ]
        }).run().each(function (node) {
          isCorrect = false;
          return false;
        });
      }

      return isCorrect;
    }

    function isPeruSubsidiary(subsidiary) {

      var country = null;
      country = search.lookupFields({
        type: 'subsidiary',
        id: subsidiary,
        columns: ['country']
      })
      country = country.country[0].value;

      return country == 'PE'

    }


    function roundAmount(currentRecord) {

      var detractionConcept = currentRecord.getValue(TRANSACTION_RECORD.fields.detractionConcept);

      var subsidiary = currentRecord.getValue(TRANSACTION_RECORD.fields.subsidiary);

      if (!isPeruSubsidiary(subsidiary)) {
        return
      }

      if (!isDetractionConceptAllowed(detractionConcept)) {
        log.debug('detractionConcept', 'The concept is not allowed');
        return
      }

      var baseCurrency = getSubsisidaryOrCompanyCurrency(subsidiary);

      var transactionCurrency = currentRecord.getValue(TRANSACTION_RECORD.fields.currency);

      var exchangerate = 1;

      if (isPeruCurrency(baseCurrency)) {
        exchangerate = currentRecord.getValue(TRANSACTION_RECORD.fields.exchangerate);
      } else {

        if (isPeruCurrency(transactionCurrency)) {
          exchangerate = 1;
        }
      }

      var detractionAmount = Number(currentRecord.getValue(TRANSACTION_RECORD.fields.detractionAmount)) * exchangerate;

      detractionAmount = Math.round(detractionAmount * 100) / 100;

      log.debug('detracAmount', detractionAmount);

      var detractionRoundAmount = Math.round(detractionAmount);

      var detractionDecimalAmount = detractionRoundAmount - detractionAmount;

      detractionDecimalAmount = detractionDecimalAmount * -1;

      detractionDecimalAmount = detractionDecimalAmount / exchangerate;

      var detraInf = getDetractionInf();

      var totalItems = currentRecord.getLineCount('item');

      var totalExpenses = currentRecord.getLineCount('expense');

      var position = -1;

      var sublist = '';

      for (var i = 0; i < totalItems; i++) {
        var isRoundLine = currentRecord.getSublistValue('item', TRANSACTION_RECORD.columns.detractionType, i);
        if (isRoundLine == 'R') {
          position = i;
          sublist = 'item';
          break;
        }
      }

      for (var i = 0; i < totalExpenses; i++) {
        var isRoundLine = currentRecord.getSublistValue('expense', TRANSACTION_RECORD.columns.exDetractionType, i);
        if (isRoundLine == 'R') {
          position = i;
          sublist = 'expense';
          break;
        }
      }

      //Doesn't exist the round line;
      if (!sublist) {

        if (totalItems > 0) {
          position = totalItems;
          currentRecord.insertLine('item', position);
          currentRecord.setSublistValue('item', TRANSACTION_RECORD.columns.item, position, detraInf.item);
          currentRecord.setSublistValue('item', TRANSACTION_RECORD.columns.description, position, 'Round');
          currentRecord.setSublistValue('item', TRANSACTION_RECORD.columns.rate, position, detractionDecimalAmount.toFixed(2));
          currentRecord.setSublistValue('item', TRANSACTION_RECORD.columns.taxcode, position, getUndefTaxCode());
          currentRecord.setSublistValue('item', TRANSACTION_RECORD.columns.detractionType, position, 'R')
        } else {
          position = totalExpenses;
          currentRecord.insertLine('expense', position);
          currentRecord.setSublistValue('expense', TRANSACTION_RECORD.columns.account, position, detraInf.acc);
          currentRecord.setSublistValue('expense', TRANSACTION_RECORD.columns.memo, position, 'Round');
          currentRecord.setSublistValue('expense', TRANSACTION_RECORD.columns.amount, position, detractionDecimalAmount.toFixed(2));
          currentRecord.setSublistValue('expense', TRANSACTION_RECORD.columns.taxcode, position, getUndefTaxCode());
          currentRecord.setSublistValue('expense', TRANSACTION_RECORD.columns.exDetractionType, position, 'R')
        }

      } else {

        if (sublist == 'item') {
          currentRecord.setSublistValue('item', TRANSACTION_RECORD.columns.item, position, detraInf.item);
          currentRecord.setSublistValue('item', TRANSACTION_RECORD.columns.description, position, 'Round');
          currentRecord.setSublistValue('item', TRANSACTION_RECORD.columns.rate, position, detractionDecimalAmount.toFixed(2));
          currentRecord.setSublistValue('item', TRANSACTION_RECORD.columns.taxcode, position, getUndefTaxCode());
          currentRecord.setSublistValue('item', TRANSACTION_RECORD.columns.detractionType, position, 'R')
        }
        if (sublist == 'expense') {
          currentRecord.setSublistValue('expense', TRANSACTION_RECORD.columns.account, position, detraInf.acc);
          currentRecord.setSublistValue('expense', TRANSACTION_RECORD.columns.memo, position, 'Round');
          currentRecord.setSublistValue('expense', TRANSACTION_RECORD.columns.amount, position, detractionDecimalAmount.toFixed(2));
          currentRecord.setSublistValue('expense', TRANSACTION_RECORD.columns.taxcode, position, getUndefTaxCode());
          currentRecord.setSublistValue('expense', TRANSACTION_RECORD.columns.exDetractionType, position, 'R')
        }
      }

    }

    function removeLine(currentRecord) {

      var line = currentRecord.findSublistLineWithValue({
        sublistId: 'item',
        fieldId: TRANSACTION_RECORD.columns.detractionType,
        value: 'R'
      });
      if (line > -1)
        currentRecord.removeLine('item', line);

      var lineEx = currentRecord.findSublistLineWithValue({
        sublistId: 'expense',
        fieldId: TRANSACTION_RECORD.columns.exDetractionType,
        value: 'R'
      });
      if (lineEx > -1)
        currentRecord.removeLine('expense', lineEx);

    }

    return {
      removeLine: removeLine,
      roundAmount: roundAmount
    }
  });
