/**
 * @NApiVersion 2.1
 * @version 05/10/2023 Richard Galvez
 * Add New Function, its name is GetTaxCodeInformation, this function return an key/map information
 * of all tax codes stores in the instance
 */
define([
  'N',
],

  function (
    N,
  ) {


    const { log, record, search } = N;

    const TAX_GROUP_RECORD = {
      type: 'customrecord_nf_taxgroup',
      fields: {
        name: 'name',
        taxCodeSale: 'custrecord_nf_taxgroup_taxcode_sales',
        taxCodePurchase: 'custrecord_nf_taxgroup_taxcode_purchase'
      }
    }

    const ITEM_RECORD = {
      fields: {
        taxGroup: 'custitem_nf_taxgroup'
      }
    }

    const TAX_CODE_RECORD = {
      type: 'customrecord_ns_pe_tax_code_st',
      fields: {
        name: 'name',
        label: 'custrecord_ns_tax_label'
      }
    }

    function getTaxCodeInformation() {

      let resultSet = {};

      search.create({
        type: TAX_CODE_RECORD.type,
        columns: [
          TAX_CODE_RECORD.fields.name,
          TAX_CODE_RECORD.fields.label
        ]
      }).run().each(node => {
        resultSet[node.id] = {
          name: node.getValue(node.columns[0]),
          label: node.getValue(node.columns[1])
        }
        return true;
      });

      return resultSet;
    }

    function getTaxes(item) {

      let contextResult = {
        sales: null,
        purchase: null
      }

      let itemContext = search.lookupFields({
        type: 'item',
        id: item,
        columns: [ITEM_RECORD.fields.taxGroup]
      })

      let taxGroup = itemContext[ITEM_RECORD.fields.taxGroup].length > 0 ?
        itemContext[ITEM_RECORD.fields.taxGroup][0].value : null;

      if (taxGroup) {

        let taxGroupContext = search.lookupFields({
          type: TAX_GROUP_RECORD.type,
          id: taxGroup,
          columns: [TAX_GROUP_RECORD.fields.taxCodeSale, TAX_GROUP_RECORD.fields.taxCodePurchase]
        });

        let taxCodeSale = taxGroupContext[TAX_GROUP_RECORD.fields.taxCodeSale].length > 0 ?
          taxGroupContext[TAX_GROUP_RECORD.fields.taxCodeSale][0].value : null;

        let taxCodePurchase = taxGroupContext[TAX_GROUP_RECORD.fields.taxCodePurchase].length > 0 ?
          taxGroupContext[TAX_GROUP_RECORD.fields.taxCodePurchase][0].value : null;


        contextResult.sales = taxCodeSale;
        contextResult.purchase = taxCodePurchase;
      }

      return contextResult;

    }

    function getTaxexByItems(arrayItem) {

      let resulset = {};
      if (arrayItem.length > 0) {
        search.create({
          type: 'item',
          columns: [
            'internalid',
            ITEM_RECORD.fields.taxGroup + "." + TAX_GROUP_RECORD.fields.taxCodeSale,
            ITEM_RECORD.fields.taxGroup + "." + TAX_GROUP_RECORD.fields.taxCodePurchase,
          ],
          filters: [
            ['internalid', 'anyof'].concat(arrayItem)
          ]
        }).run().each(node => {

          let item = node.id;
          let taxCodeSale = node.getValue(node.columns[1]) ? node.getValue(node.columns[1]) : null;
          let taxCodePurchase = node.getValue(node.columns[2]) ? node.getValue(node.columns[2]) : null;

          resulset[item] = {
            sales: taxCodeSale,
            purchase: taxCodePurchase
          }

          return true;
        });
      }
      return resulset;
    }

    return {
      getTaxes,
      getTaxexByItems,
      getTaxCodeInformation
    }

  });
