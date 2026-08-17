/**
 * @NApiVersion 2.1
 */
define([
  'N',
],

  (
    N,
  ) => {

    const { log, https, search, record, error, redirect, runtime } = N;

    const BATCH_SERIE_RECORD = {
      type: 'customrecord_ns_serie_preimpreso',
      fields: {
        subsidiary: 'custrecord_ns_serie_preimpreso_subsi',
        serie: 'custrecord_ns_serie_preimpreso_value',
        base: 'custrecord_ns_serie_preimpreso_base',
        preprinted: 'custrecord_ns_serie_preimpreso_preprint',
        transactionType: 'custrecord_ns_serie_preimpreso_t_type',
        transaction: 'custrecord_ns_serie_preimpreso_trans'
      }
    }

    const SERIE_RECORD = {
      type: 'customrecord_ns_serie_cxc',
      fields: {
        print: 'custrecord_ns_serie_impresion',
        digits: 'custrecord_ns_digitos',
        firstValue: 'custrecord_ns_serie_first_value',
        start: 'custrecord_ns_serie_inicio'
      }
    }

    let suiteletContext = {
      scriptId: 'customscript_nf_suitelet_prepinted',
      deploymentId: 'customdeploy_nf_suitelet_prepinted'
    }

    let suiteletCorrectNumber = {
      scriptId: 'customscript_nf_suitelet_corr_preprinted',
      deploymentId: 'customdeploy_nf_suitelet_corr_preprinted'
    }

    function isServer() {

      return this["window"] ? false : true
    }

    function executeServerPrePrinted(transactionRecord) {

      let isCorrect = false;
      let count = 0;
      let maxCall = 10

      while (count < maxCall && !isCorrect) {

        try {
          let request = https.requestSuitelet({
            scriptId: suiteletContext.scriptId,
            deploymentId: suiteletContext.deploymentId,
            method: 'POST',
            //external: true,
            body: JSON.stringify({
              serie: transactionRecord.getValue('custbody_ns_series_cxc') ? transactionRecord.getValue('custbody_ns_series_cxc') :
                transactionRecord.getValue('custbody_ns_serie_cxc_location')
            })
          });

          log.debug('requet Suitelet', request.body);

          request = JSON.parse(request.body);

          if (request.status) {
            transactionRecord.setValue('custbody_ns_num_correlativo', request.number);
          }

        } catch (err) {
          log.debug('Err Petition', err);
        }
        count++;

      }

      if (count >= maxCall) {
        throw error.create({
          message: 'PreprintedServer.Error',
          name: 'The Server does not respond.',
          notifyOff: false
        })
      }
    }

    /*------------------------- New Version ----------------------*/


    function printPreprintNumber(transactcionRecord) {

      let serieContext = search.lookupFields({
        type: 'transaction',
        id: transactcionRecord.id,
        columns: ["custbody_ns_series_cxc", 'custbody_ns_serie_cxc_location', 'subsidiary']
      })

      let serieGlobal = serieContext["custbody_ns_series_cxc"].length ?
        serieContext["custbody_ns_series_cxc"][0].value : '';
      let serieLocation = serieContext["custbody_ns_serie_cxc_location"].length ?
        serieContext["custbody_ns_serie_cxc_location"][0].value : '';

      let subsidiary = serieContext['subsidiary'][0].value;

      let serie = serieGlobal ? serieGlobal : serieLocation;

      if (serie) {

        let isCorrect = false;
        let count = 0;
        let maxCall = 10

        while (count < maxCall && !isCorrect) {

          try {

            let request = https.requestSuitelet({
              scriptId: suiteletContext.scriptId,
              deploymentId: suiteletContext.deploymentId,
              method: 'POST',
              //external: true,
              body: JSON.stringify({
                serie: serie,
                transaction: transactcionRecord.id,
                transactionType: transactcionRecord.type,
                subsidiary: subsidiary
              })
            });

            log.debug('requet Suitelet', request.body);

            request = JSON.parse(request.body);
            isCorrect = true;
          } catch (err) {
            log.debug('Err Petition', err);
          }
          count++;

        }

        if (count >= maxCall) {
          throw error.create({
            message: 'PreprintedServer.Error (' + transactcionRecord.id + " | " + transactcionRecord.type + ")",
            name: 'The Server does not respond.',
            notifyOff: false
          })
        }

      }


    }


    function getStartValue(serie) {

      let baseNumber = search.lookupFields({
        type: SERIE_RECORD.type,
        id: serie,
        columns: [SERIE_RECORD.fields.firstValue]
      });

      return Number(baseNumber[SERIE_RECORD.fields.firstValue]);

    }

    function createSerieBatch(context) {

      let { transaction, transactionType, serie, subsidiary } = context;

      let batchRecord = record.create({ type: BATCH_SERIE_RECORD.type });

      batchRecord.setValue(BATCH_SERIE_RECORD.fields.subsidiary, subsidiary);
      batchRecord.setValue(BATCH_SERIE_RECORD.fields.serie, serie);
      batchRecord.setValue(BATCH_SERIE_RECORD.fields.transaction, transaction);
      batchRecord.setValue(BATCH_SERIE_RECORD.fields.transactionType, transactionType);
      batchRecord.setValue(BATCH_SERIE_RECORD.fields.base, getStartValue(serie));

      return batchRecord.save();

    }


    function _quantityBeforeId(batchId, serie) {

      let number = 0;

      search.create({
        type: BATCH_SERIE_RECORD.type,
        filters:
          [
            ["internalidnumber", "lessthan", batchId],
            'AND',
            [BATCH_SERIE_RECORD.fields.serie, 'anyof', serie],
            'AND',
            ['isinactive','is','F']
          ],
        columns:
          [{
            name: "internalid",
            summary: "COUNT",
          }]
      }).run().each(node => {

        number = Number(node.getValue(node.columns[0]));

        return false;
      })

      return number;
    }

    function getNextNumber(serie) {
      let number = 0;
      search.create({
        type: BATCH_SERIE_RECORD.type,
        filters: [
          [BATCH_SERIE_RECORD.fields.serie, 'anyof', serie],
          'AND',
            ['isinactive','is','F']
        ],
        columns:
          [{
            name: "internalid",
            summary: "COUNT",
          }]
      }).run().each(node => {
        number = Number(node.getValue(node.columns[0]));
        return false;
      });

      let serieRecord = record.load({ type: SERIE_RECORD.type, id: serie })

      let digits = Number(serieRecord.getValue(SERIE_RECORD.fields.digits));
      let base = Number(serieRecord.getValue(SERIE_RECORD.fields.firstValue));
      if (!base) {
        base = Number(serieRecord.getValue(SERIE_RECORD.fields.start));
        serieRecord.setValue(SERIE_RECORD.fields.firstValue, base);
        serieRecord.save({ disableTriggers: true })
      }

      number = base + number + 1;

      let printedNumber = "" + number;
      let pendingDigits = digits - printedNumber.length;

      for (var i = 0; i < pendingDigits; i++) {
        printedNumber = "0" + printedNumber;
      }
      return printedNumber;
    }


    function sleep(ms) {
      var esperarHasta = new Date().getTime() + ms;
      while (new Date().getTime() < esperarHasta) continue;
    };


    function generateNumber(batchId) {

      let maxCount = 5;
      let currentCount = 0;

      while (currentCount < maxCount) {

        currentCount++;

        try {

          let batchRecord = record.load({ type: BATCH_SERIE_RECORD.type, id: batchId });

          let serie = batchRecord.getValue(BATCH_SERIE_RECORD.fields.serie);
          let base = batchRecord.getValue(BATCH_SERIE_RECORD.fields.base);
          base = base == 0 ? 0 : Number(base);

          let transaction = batchRecord.getValue(BATCH_SERIE_RECORD.fields.transaction);
          let transType = batchRecord.getValue(BATCH_SERIE_RECORD.fields.transactionType);

          let legalDoc = search.lookupFields({
            type: 'transaction',
            id: transaction,
            columns: ['custbody_ns_document_type.custrecord_ns_prefix_tipo_documento']
          })

          legalDoc = legalDoc['custbody_ns_document_type.custrecord_ns_prefix_tipo_documento'];

          let quantityNumber = _quantityBeforeId(batchId, serie);

          let currentNumber = base + quantityNumber + 1;

          /*----------------------- Load Serie Record ------------------------*/
          let serieRecord = record.load({ type: SERIE_RECORD.type, id: serie })

          let digits = Number(serieRecord.getValue(SERIE_RECORD.fields.digits));
          let serieName = serieRecord.getValue(SERIE_RECORD.fields.print);

          let printedNumber = "" + currentNumber;
          let pendingDigits = digits - printedNumber.length;

          for (var i = 0; i < pendingDigits; i++) {
            printedNumber = "0" + printedNumber;
          }

          record.submitFields({
            type: transType,
            id: transaction,
            values: {
              'tranid': legalDoc + " " + serieName + "-" + printedNumber,
              'custbody_ns_num_correlativo': printedNumber
            },
            options: {
              disableTriggers: true,
              ignoreMandatoryFields: true
            }
          });

          batchRecord.setValue(BATCH_SERIE_RECORD.fields.preprinted, printedNumber);
          batchRecord.save({ disableTriggers: true })

          break;

        } catch (err) {
          log.error('GenerateNumber.error', err);
        }
        sleep(500);

      }
    }

    /** 25/07/2024 : Version Manual */

    function getLastSerieBatch(transaction) {

      let batchId = null;

      search.create({
        type: BATCH_SERIE_RECORD.type,
        columns: [
          {
            name: 'internalid',
            sort: 'DESC'
          }
        ],
        filters: [
          [BATCH_SERIE_RECORD.fields.transaction, 'anyof', transaction],
          'AND',
            ['isinactive','is','F']
        ]
      }).run().each(node => {

        batchId = node.id;

        return false;
      });

      return batchId;
    }

    const _PreprintedValidator = {

      updateNumber(batch, number, overwrite) {

        let batchRecord = record.load({ type: BATCH_SERIE_RECORD.type, id: batch });

        let serie = batchRecord.getValue(BATCH_SERIE_RECORD.fields.serie);
        let base = batchRecord.getValue(BATCH_SERIE_RECORD.fields.base);
        base = base == 0 ? 0 : Number(base);

        let transaction = batchRecord.getValue(BATCH_SERIE_RECORD.fields.transaction);
        let transType = batchRecord.getValue(BATCH_SERIE_RECORD.fields.transactionType);

        let legalDoc = search.lookupFields({
          type: 'transaction',
          id: transaction,
          columns: ['custbody_ns_document_type.custrecord_ns_prefix_tipo_documento']
        })

        legalDoc = legalDoc['custbody_ns_document_type.custrecord_ns_prefix_tipo_documento'];

        /*----------------------- Load Serie Record ------------------------*/
        let serieRecord = record.load({ type: SERIE_RECORD.type, id: serie })

        let serieName = serieRecord.getValue(SERIE_RECORD.fields.print);

        record.submitFields({
          type: transType,
          id: transaction,
          values: {
            'tranid': legalDoc + " " + serieName + "-" + number,
            'custbody_ns_num_correlativo': number
          },
          options: {
            disableTriggers: true,
            ignoreMandatoryFields: true
          }
        });

        if (!overwrite) {
          batchRecord.setValue(BATCH_SERIE_RECORD.fields.preprinted, number);
          batchRecord.save({ disableTriggers: true })
        }

      },

      getCurrentSerieAndNumber: (transaction) => {

        let serieContext = search.lookupFields({
          type: 'transaction',
          id: transaction,
          columns: ["custbody_ns_series_cxc", 'custbody_ns_serie_cxc_location', 'subsidiary', 'custbody_ns_num_correlativo', 'tranid']
        })

        let number = serieContext['custbody_ns_num_correlativo'];

        let serieGlobal = serieContext["custbody_ns_series_cxc"].length ?
          serieContext["custbody_ns_series_cxc"][0].value : '';

        let serieLocation = serieContext["custbody_ns_serie_cxc_location"].length ?
          serieContext["custbody_ns_serie_cxc_location"][0].value : '';

        let subsidiary = serieContext['subsidiary'][0].value;

        let serie = serieGlobal ? serieGlobal : serieLocation;

        let print = serieContext["tranid"]

        return {
          number, subsidiary, serie, print
        }

      },

      getBatchInformation: (batch) => {

        let batchRecord = record.load({ type: BATCH_SERIE_RECORD.type, id: batch });

        let serie = batchRecord.getValue(BATCH_SERIE_RECORD.fields.serie);

        let transaction = batchRecord.getValue(BATCH_SERIE_RECORD.fields.transaction);

        let legalDoc = search.lookupFields({
          type: 'transaction',
          id: transaction,
          columns: ['custbody_ns_document_type.custrecord_ns_prefix_tipo_documento']
        })

        legalDoc = legalDoc['custbody_ns_document_type.custrecord_ns_prefix_tipo_documento'];


        /*----------------------- Load Serie Record ------------------------*/
        let serieRecord = record.load({ type: SERIE_RECORD.type, id: serie })

        let serieName = serieRecord.getValue(SERIE_RECORD.fields.print);


        return {
          serie: batchRecord.getValue(BATCH_SERIE_RECORD.fields.serie),
          subsidiary: batchRecord.getValue(BATCH_SERIE_RECORD.fields.subsidiary),
          id: batch,
          number: batchRecord.getValue(BATCH_SERIE_RECORD.fields.preprinted),
          base: Number(batchRecord.getValue(BATCH_SERIE_RECORD.fields.base)),
          print: legalDoc + " " + serieName + "-" + batchRecord.getValue(BATCH_SERIE_RECORD.fields.preprinted)
        }

      },

      getCorrectBatchNumber: (serie, batch, base) => {

        let quantityNumber = _quantityBeforeId(batch, serie);

        let currentNumber = base + quantityNumber + 1;

        /*----------------------- Load Serie Record ------------------------*/
        let serieRecord = record.load({ type: SERIE_RECORD.type, id: serie })

        let digits = Number(serieRecord.getValue(SERIE_RECORD.fields.digits));

        let printedNumber = "" + currentNumber;
        let pendingDigits = digits - printedNumber.length;

        for (var i = 0; i < pendingDigits; i++) {
          printedNumber = "0" + printedNumber;
        }

        return printedNumber;

      },

      isThereDuplicateNumber: (serie, number) => {

            let flag = false;

        let numbers = search.create({
          type: type,
          filters:
            [
              [
                ['custbody_ns_series_cxc', 'anyof', serie],
                'OR',
                ['custbody_ns_serie_cxc_location', 'anyof', serie]
              ],
              'AND',
              ['custbody_ns_num_correlativo', 'is', number],
              'AND',
              ['mainline', 'is', 'T']
            ],
          columns:
            [
              {
                name: 'internalid',
                summary: 'COUNT'
              }
            ]
        }).run().each(node => {

          let total = Number(node.getValue(node.columns[0]));

          if (total > 1) {
            flag = true;
          }

          return false;

        })

        return flag;
      }


    }

    function checkAndRedirectDuplicate(transactionRecord) {

      log.debug('Check And Redirect Preprinted', '---- Start ----');

      try {
        let transaction = transactionRecord.id;
        let transactionType = transactionRecord.type;

        if (runtime.executionContext != runtime.ContextType.USER_INTERFACE) {
          log.debug('Check And Redirect', 'The transaction was not loaded using UI')
          return;
        }

        let batchId = getLastSerieBatch(transaction);

        if (!batchId) {
          log.debug('Check And Redirect', 'The Transaction was not found :' + transaction);
          return
        }

        let transactionInformation = _PreprintedValidator.getCurrentSerieAndNumber(transaction);

        let currentBatchInformation = _PreprintedValidator.getBatchInformation(batchId);

        let correctBatchNumber = _PreprintedValidator.getCorrectBatchNumber(
          currentBatchInformation.serie,
          currentBatchInformation.id,
          currentBatchInformation.base
        );

        if (transactionInformation.number != currentBatchInformation.number) {
          log.debug('Check And Redirect', 'The preprinted number was modified.'
            + `transaction : ${transactionInformation.number} | batch : ${currentBatchInformation.number}`);

          if (_PreprintedValidator.isThereDuplicateNumber(currentBatchInformation.serie, transactionInformation.number, transactionType)) {

            log.debug('Check And Redirect', 'The number has duplicated');

            redirect.toSuitelet({
              scriptId: suiteletCorrectNumber.scriptId,
              deploymentId: suiteletCorrectNumber.deploymentId,
              parameters: {
                transaction: transaction,
                transactionType: transactionType
              }
            });

          }

          return
        }

        if (correctBatchNumber == currentBatchInformation.number) {
          log.debug('Check And Redirect', 'The preprinted number is correct');

          let transactionPrint = transactionInformation.print;
          let batchPrint = currentBatchInformation.print;

          log.debug('Check And Redirect', `Compare Tran id (TR : ${transactionPrint} | BA : ${batchPrint})`);

          if (transactionPrint != batchPrint) {
         
            log.debug('Check And Redirect', 'The Tranid is diferent to generate by batch');

            redirect.toSuitelet({
              scriptId: suiteletCorrectNumber.scriptId,
              deploymentId: suiteletCorrectNumber.deploymentId,
              parameters: {
                transaction: transaction,
                transactionType: transactionType
              }
            });

          }

          return
        }

        log.debug('Check And Redirect', 'The preprinted number was created incorrectly');

        redirect.toSuitelet({
          scriptId: suiteletCorrectNumber.scriptId,
          deploymentId: suiteletCorrectNumber.deploymentId,
          parameters: {
            transaction: transaction,
            transactionType: transactionType
          }
        });
      } catch (err) {
        log.error('check And Redirect', typeof err == 'object' ? err.stack : err);
      }

      log.debug('Check And Redirect Preprinted', '---- End ----');

    }

    return {
      executeServerPrePrinted,
      isServer,
      generateNumber,
      getNextNumber,
      createSerieBatch,
      printPreprintNumber,
      checkAndRedirectDuplicate,
      getLastSerieBatch,
      correctFunctions: _PreprintedValidator
    }

  });
