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
    var error = N.error;

    var TOKEN_INFORMATION = {
      type: 'customrecord_nf_migo_token_inf',
      fields: {
        'active': 'custrecord_nf_migo_token_isenabled',
        'token': 'custrecord_nf_migo_token_value',
        'limit': 'custrecord_nf_migo_token_limit',
        'norestrict': 'custrecord_nf_migo_token_no_restrict'
      }
    }

    function getInformation() {

      var searchContext = search.create({
        type: TOKEN_INFORMATION.type,
        columns: [
          TOKEN_INFORMATION.fields.token,
          TOKEN_INFORMATION.fields.limit,
          TOKEN_INFORMATION.fields.norestrict
        ],
        filters: [
          [TOKEN_INFORMATION.fields.active, 'is', 'T']
        ]
      }).run().getRange(0, 10);

      if (!searchContext || searchContext.length == 0)
        throw error.create({
          name: 'API_TOKEN_ERROR',
          message: 'The token does not exist or is not found. Please check the record.'
        });

      var token = searchContext[0].getValue(TOKEN_INFORMATION.fields.token);
      var limit = searchContext[0].getValue(TOKEN_INFORMATION.fields.limit);
      var norestrict = searchContext[0].getValue(TOKEN_INFORMATION.fields.norestrict);
      if (norestrict == true || norestrict == 'T')
        limit = -1;

      return {
        token: token,
        limit: limit
      }
    }

    return {
      getInformation: getInformation
    }

  });
