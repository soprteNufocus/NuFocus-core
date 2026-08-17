/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope Public
 */


define([
  'N'
],

  function (
    N
  ) {

    const search = N.search;
    const record = N.record;
    const log = N.log;

    function onRequest(scriptContext) {

      if (scriptContext.request.method == 'POST') {

        let dataContext = scriptContext.request.body;
        dataContext = JSON.parse(dataContext);

        let operation = scriptContext.request.headers["operation"];

        log.debug('operation', operation);

        log.debug('data', dataContext);

        let responseData = {};

        switch (operation) {

          case 'search': {
            responseData = [];
            let searchContext = search.create(dataContext);
            let searchResult = searchContext.run().getRange(0, 1000);
            for (var i = 0; i < searchResult.length; i++) {
              let row = searchResult[i];
              let columns = row.columns;
              let rowData = {};
              columns.forEach(column => {
                rowData[column.label] = { value: row.getValue(column), text: row.getValue(column) };
              })
              responseData.push(rowData);
            }
            break;
          }

          case 'record': {
            responseData = record.load(dataContext);
            log.debug('record', responseData);
            break;
          }

        }
        scriptContext.response.write(JSON.stringify(responseData))
      }
    }


    return {
      onRequest
    };

  });
