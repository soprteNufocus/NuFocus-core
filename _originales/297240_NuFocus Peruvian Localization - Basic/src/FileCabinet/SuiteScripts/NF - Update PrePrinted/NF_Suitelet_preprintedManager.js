/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */

define(['N', './NF_Library_preprintedManager'],
  function (N, preprintedManager) {

    const { record, search, log } = N;


    /*function onRequest(context) {

      if (context.request.method == 'POST') {

        let response = { status: true }

        try {
          let body = JSON.parse(context.request.body);

          let { serie } = body;

          let serieRecord = record.load({ type: SERIE_RECORD.type, id: serie })

          let digits = Number(serieRecord.getValue(SERIE_RECORD.fields.digits));
          let name = serieRecord.getValue(SERIE_RECORD.fields.name);
          let start = Number(serieRecord.getValue(SERIE_RECORD.fields.start));

          let next = start + 1;
          let number = "" + next;
          while (number.length < digits) {
            number = "0" + number;
          }

          log.debug('Serie selected', name);

          serieRecord.setValue(SERIE_RECORD.fields.start, next);
          serieRecord.save({ disableTriggers: true })

          response.number = number;

        } catch (err) {
          response.status = false;
          response.error = err.message;
        }
        context.response.write(JSON.stringify(response));

      }
    }*/

    function onRequest(context) {

      if (context.request.method == 'POST') {

        let response = { status: true }

        try {
          let body = JSON.parse(context.request.body);

          let { serie, subsidiary, transactionType, transaction } = body;

          let serieRecord = record.load({ type: 'customrecord_ns_serie_cxc', id: serie });

          let firstValue = serieRecord.getValue('custrecord_ns_serie_first_value');

          if (!firstValue) {
            let initValue = Number(serieRecord.getValue('custrecord_ns_serie_inicio'));
            serieRecord.setValue('custrecord_ns_serie_first_value', initValue);
            serieRecord.save({ disableTriggers: true })
          }

          response.number = preprintedManager.createSerieBatch({ serie, subsidiary, transaction, transactionType });

        } catch (err) {
          log.error('log', err);
          response.status = false;
          response.error = err.message;
        }
        context.response.write(JSON.stringify(response));

      }
    }

    return {
      onRequest: onRequest
    };
  });
