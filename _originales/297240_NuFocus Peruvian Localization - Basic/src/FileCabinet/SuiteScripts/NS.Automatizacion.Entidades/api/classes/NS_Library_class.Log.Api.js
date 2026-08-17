/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['N'],

  function (N) {

    /* Standard Modules */
    var record = N.record;
    var search = N.search;
    var runtime = N.runtime;
    var log = N.log;

    var LOG_INFORMATION = {
      type: 'customrecord_nf_migo_request_log',
      fields: {
        'request': 'custrecord_nf_migo_request_log_input',
        'response': 'custrecord_nf_migo_request_log_output',
        'created': 'created',
        'user': 'custrecord_nf_migo_request_log_user',
        'operation': 'custrecord_nf_migo_request_log_op'
      }
    }


    function saveLine(operation, request, response) {

      var logRecord = record.create({ type: LOG_INFORMATION.type });

      if (runtime.getCurrentUser().id > 0) {
       // logRecord.setValue(LOG_INFORMATION.fields.user, runtime.getCurrentUser().id);
      }
      logRecord.setValue(LOG_INFORMATION.fields.operation, operation);
      logRecord.setValue(LOG_INFORMATION.fields.request, typeof request == 'object' ? JSON.stringify(request) : request);
      logRecord.setValue(LOG_INFORMATION.fields.response, typeof response == 'object' ? JSON.stringify(response) : response);

      logRecord.save();

      return true;
    }

    function getNumberOfRequestDoes(time) {

      var requestNumber = 0;

      var searchContext = search.create({
        type: LOG_INFORMATION.type,
        columns: [
          { name: 'internalid', summary: 'count' }
        ],
        filters: [
          ["created", "onorafter", "minutesago" + time]
        ]
      }).run().getRange(0, 10);

      if (searchContext && searchContext.length > 0) {
        requestNumber = Number(searchContext[0].getValue(searchContext[0].columns[0]));
      }
      return requestNumber;
    }

    return {
      saveLine: saveLine,
      getNumberOfRequestDoes: getNumberOfRequestDoes
    }



  });
