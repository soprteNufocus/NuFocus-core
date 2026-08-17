/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['N'],

  function(N) {

    /* Standard Modules */
    var record = N.record;
    var search = N.search;
    var runtime = N.runtime;
    var log = N.log;

    /*Global Variables */
    var Features = {
      'VALIDATION_RUC': 1,
      'UPDATE_TRANID_P2P': 2,
      'SUITEGL_PURCHASE_VARIATION': 3,
      'UPDATE_TRANID_O2C': 4,
      'CORRELATIVE_SALES_SERIE': 5,
      'PERCENT_DETRACTION': 6,
      'OTHERS': 7,
      'REPORT_EXPENSE_CHECK': 8
    };

    var RecordFeature = {
      type: 'customrecord_ns_features',
      field: {
        name: 'name',
        state: 'custrecord_feature_state',
        description: 'custrecord_ns_feature_description',
        group: 'custrecord_ns_feature_group',
        subsidiary: 'custrecord_ns_feature_subsidiary'
      }
    }

    function NoFocusFeatures(inputSubsi) {
      var arrayFeatures = [];
      var subsidiary = 1;
      if (runtime.isFeatureInEffect('SUBSIDIARIES')) {
        subsidiary = inputSubsi;
      }
      search.create({
        type: RecordFeature.type,
        columns: ['internalid'],
        filters: [
          [RecordFeature.field.subsidiary, 'anyof', subsidiary]
        ]
      }).run().each(function(node) {
        var featureId = node.getValue('internalid');
        arrayFeatures.push(Number(featureId));
        return true;
      });

      this.features = arrayFeatures;
      this.subsidiary = subsidiary;
      log.error('Features', this);

    }

    NoFocusFeatures.prototype.isEnabled = function(feature) {
      var isEnabled = this.features.indexOf(Number(feature)) > -1 ? true : false;
      return isEnabled;
    }
    return {
      Features: Features,
      load: function(subsidiary) {
        return new NoFocusFeatures(subsidiary);
      }
    }
  });
