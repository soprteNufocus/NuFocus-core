/**
 * @NApiVersion 2.1
 */
define([
  'N',
],

  function (
    N,
  ) {



    const { log, record, search } = N;

    const Features = {
      sales: 12,
      purchase: 13
    }

    const FEATURES_RECORD = {
      type: 'customrecord_ns_features',
      fields: {
        subsidiary: 'custrecord_ns_feature_subsidiary',
      }
    }

    function isTaxGroupFeatureEnabled(subsidiary, type) {

      let currentFeature = Features[type];

      log.error(subsidiary,currentFeature);

      if (!currentFeature) return false;

      if (!subsidiary) return false;

      let rowFeatures = search.create({
        type: FEATURES_RECORD.type,
        columns: ['internalid'],
        filters: [
          ['internalid', 'anyof', currentFeature],
          'And',
          [FEATURES_RECORD.fields.subsidiary, 'anyof', subsidiary]
        ]
      }).run().getRange(0, 1);

      if (rowFeatures.length > 0) {
        return true;
      }
      else {
        return false;
      }
    }

    return {
      isTaxGroupFeatureEnabled
    }

  });
