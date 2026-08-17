/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope Public
 */

/*
  10/09/2022 (Richard Galvez)
  -< Add the "CheckReport" Action, it check if a report has its enabled flow.
*/

define([
  '../api/NS_Library_Main.Api',
  'N/log',
  'N/search',
  'N/runtime'
],

  function (
    MigoAPI,
    log,
    search,
    runtime
  ) {


    var operations = {
      'isFeatureNumberEnabled': function (input) {

        var searchFeatures = search.create({
          type: "customrecord_ns_features",
          filters: [
            ['isinactive', 'is', 'F'],
            'AND',
            ['internalid', 'is', 1],
            'AND',
            ['custrecord_ns_feature_subsidiary', 'anyof'].concat(input.subsidiary)
          ],
          columns: ['internalid']
        });
        searchFeatures = searchFeatures.run().getRange(0, 1);
        return { success: searchFeatures.length > 0 };
      },
      'checkSubsidiaryPeru': function (input) {

        var searchContext = search.create({
          type: 'subsidiary',
          filters: [
            ['internalid', 'anyof'].concat(input.subsidiary),
            'AND',
            ['country', 'anyof', 'PE']
          ]
        }).run().getRange(0, 10);


        if (searchContext.length > 0) {
          return { success: true };
        } else {
          return { success: false };
        }
      },
      'checkDocumentIfExist': function (input) {

       // FEATURE DE SUBSIDIARIA
        var featureSubsidiary = runtime.isFeatureInEffect({
           feature: "SUBSIDIARIES"
        });
        if (featureSubsidiary || featureSubsidiary == 'T') {
          var searchContext = {
          type: input.record,
          columns: ['internalid'],
          filters: [
            [input.field, 'is', input.number],
            'AND',
            ['subsidiary', 'anyof'].concat(input.subsidiary),
            'AND',
            ['custentity_ns_doc_type_iden', 'anyof', input.docType]
          ]
         }
        } else {
          var searchContext = {
          type: input.record,
          columns: ['internalid'],
          filters: [
            [input.field, 'is', input.number],
            /*'AND',
            ['subsidiary', 'anyof'].concat(input.subsidiary),*/
            'AND',
            ['custentity_ns_doc_type_iden', 'anyof', input.docType]
          ]
         }
        }
        if (input.id) {
          searchContext.filters.push('AND');
          searchContext.filters.push(['internalid', 'noneof', input.id]);
        }
        log.error('searchCriteria', searchContext);

        searchContext = search.create(searchContext).run().getRange(0, 100);
        return { success: searchContext.length > 0 }

      },
      'MigoApi.dni': function (input) {
        return MigoAPI.open().verDNI(input.dni);
      },
      'MigoApi.ruc': function (input) {
        return MigoAPI.open().verTodaInformacionRuc(input.ruc);
      }
    }




    function onRequest(scriptContext) {
      if (scriptContext.request.method == 'POST') {
        scriptContext.response.setHeader('Content-Type', 'application/json');
        try {

          var operation = scriptContext.request.headers["nf-action"];

          var input = JSON.parse(scriptContext.request.body);

          var resultSet = operations[operation](input);

          scriptContext.response.write(JSON.stringify(resultSet));
        } catch (err) {

          log.error('Middle.Error', err);
          var resultSet = { success: false, message: err };

          scriptContext.response.write(JSON.stringify(resultSet));
        }
      }
    }

    return {
      onRequest: onRequest
    };

  });
