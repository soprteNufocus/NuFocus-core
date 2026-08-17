/**
 * @NApiVersion 2.1
 * @NModuleScope Public
 */

define([
  'N'
],

  function (
    N
  ) {

    const url = N.url;

    function executeOperation(operation, context) {

      let path = url.resolveScript({
        deploymentId: 'customdeploy_ns_handler_client_op',
        scriptId: 'customscriptns_handler_client_op'
      });

      let request = new XMLHttpRequest();

      request.open('POST', path, false);

      request.setRequestHeader('operation', operation);

      request.send(JSON.stringify(context));

      console.log(request.response);

      return JSON.parse(request.response);

    }

    function _search(context) {
      return executeOperation('search', context);
    }

    function _record(context) {
      return executeOperation('record', context);
    }

    return {
      search: _search,
      record: _record
    }

  });
