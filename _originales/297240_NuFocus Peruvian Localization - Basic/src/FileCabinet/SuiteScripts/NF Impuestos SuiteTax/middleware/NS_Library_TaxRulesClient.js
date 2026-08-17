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

    const scriptContext = {
      scriptId: 'customscript_nf_taxrules_stlt',
      deploymentId: 'customdeploy_nf_taxrules_stlt'
    }


    function getData(codes, country, subsidiary) {

      let params = { codes, country, subsidiary };

      let middleware = url.resolveScript({
        deploymentId: scriptContext.deploymentId,
        scriptId: scriptContext.scriptId
      });

      let request = new XMLHttpRequest();

      request.open('POST', middleware, false);

      request.send(JSON.stringify(params))

      let response = request.response;

      response = JSON.parse(response);

      if (response.status == false)
        throw response.error;

      return response.data;
    }

    function getDataAsync(codes, country, subsidiary, execute) {

      let params = { codes, country, subsidiary };

      let middleware = url.resolveScript({
        deploymentId: scriptContext.deploymentId,
        scriptId: scriptContext.scriptId
      });

      let request = new XMLHttpRequest();

      request.open('POST', middleware, true);

      request.send(JSON.stringify(params))


      request.onload = () => {

        let response = request.response;

        response = JSON.parse(response);

        if (response.status == false)
          throw response.error;

        let data = response.data;
        execute(data);

      }
    }


    return { getData, getDataAsync }

  });
